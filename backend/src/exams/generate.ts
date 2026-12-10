import { z } from 'zod';
import { chatJSON } from '../services/aiService';
import { JSON_ONLY_REMINDER, systemMessage, userMessage } from '../services/prompts';
import type { CefrLevel } from '../types/models';
import { fallbackFor } from './bank';
import type { ExamBlueprint, ExamItemKind } from './config';
import { examItemsAgent } from './prompts';
import type { ExamItem, ListenWriteItem, McqItem, SpokenItem } from './types';

const AI_TTL_MS = 30 * 60 * 1000;
const FALLBACK_TTL_MS = 5 * 60 * 1000;

interface CachedSet {
  items: ExamItem[];
  source: 'ai' | 'fallback';
  createdAt: number;
}

const cache = new Map<string, CachedSet>();

const mcqSchema = z.object({
  id: z.string().min(1),
  kind: z.literal('mcq'),
  level: z.enum(['A1', 'A2', 'B1', 'B2', 'C1']),
  prompt: z.string().min(5),
  options: z.array(z.string().min(1)).length(4),
  correctIndex: z.number().int().min(0).max(3),
  skill: z.enum(['grammar', 'vocabulary', 'reading']),
});

const spokenSchema = z.object({
  id: z.string().min(1),
  kind: z.literal('spoken'),
  level: z.enum(['A1', 'A2', 'B1', 'B2', 'C1']),
  prompt: z.string().min(5),
  hintAr: z.string().min(2),
  keyPoints: z.array(z.string().min(1)).min(1).max(6),
});

const listenSchema = z.object({
  id: z.string().min(1),
  kind: z.literal('listen_write'),
  level: z.enum(['A1', 'A2', 'B1', 'B2', 'C1']),
  audioText: z.string().min(5),
  answerText: z.string().min(5),
  hintAr: z.string().min(2),
});

const payloadSchema = z.object({
  items: z.array(z.discriminatedUnion('kind', [mcqSchema, spokenSchema, listenSchema])).min(1),
});

function blueprintKey(blueprint: ExamBlueprint): string {
  const levels = blueprint.levels.map((entry) => entry.level).join('-');
  const counts = `${blueprint.counts.mcq}/${blueprint.counts.spoken}/${blueprint.counts.listen_write}`;
  return `${blueprint.kind}:${levels}:${counts}`;
}

function isFresh(set: CachedSet | undefined): set is CachedSet {
  if (!set) return false;
  const ttl = set.source === 'ai' ? AI_TTL_MS : FALLBACK_TTL_MS;
  return Date.now() - set.createdAt < ttl;
}

/** Takes `count` items for a kind, spreading them evenly over the blueprint's levels. */
function takeForKind(items: ExamItem[], kind: ExamItemKind, count: number, levels: CefrLevel[]): ExamItem[] {
  const perLevel = Math.max(1, Math.ceil(count / Math.max(1, levels.length)));
  const picked: ExamItem[] = [];
  const used = new Set<string>();
  for (const level of levels) {
    const ofLevel = items.filter((item) => item.kind === kind && item.level === level && !used.has(item.id));
    for (const item of ofLevel.slice(0, perLevel)) {
      picked.push(item);
      used.add(item.id);
    }
  }
  // Top up from any level if the spread did not reach the count.
  for (const item of items) {
    if (picked.length >= count) break;
    if (item.kind === kind && !used.has(item.id)) {
      picked.push(item);
      used.add(item.id);
    }
  }
  return picked.slice(0, count);
}

function buildFromFallback(blueprint: ExamBlueprint): ExamItem[] {
  const levels = blueprint.levels.map((entry) => entry.level);
  const pool: ExamItem[] = [];
  for (const level of levels) {
    const bank = fallbackFor(level);
    pool.push(...bank.mcq, ...bank.spoken, ...bank.listen_write);
  }
  return [
    ...takeForKind(pool, 'mcq', blueprint.counts.mcq, levels),
    ...takeForKind(pool, 'spoken', blueprint.counts.spoken, levels),
    ...takeForKind(pool, 'listen_write', blueprint.counts.listen_write, levels),
  ];
}

function completeWithFallback(items: ExamItem[], blueprint: ExamBlueprint): ExamItem[] {
  const levels = blueprint.levels.map((entry) => entry.level);
  const result: ExamItem[] = [];
  const used = new Set<string>();

  for (const kind of ['mcq', 'spoken', 'listen_write'] as ExamItemKind[]) {
    const wanted = blueprint.counts[kind];
    const chosen = takeForKind(items, kind, wanted, levels);
    for (const item of chosen) {
      result.push(item);
      used.add(item.id);
    }
    if (chosen.length >= wanted) continue;

    const pool: ExamItem[] = levels.flatMap((level) => {
      const bank = fallbackFor(level);
      if (kind === 'mcq') return bank.mcq as ExamItem[];
      if (kind === 'spoken') return bank.spoken as ExamItem[];
      return bank.listen_write as ExamItem[];
    });
    for (const item of pool) {
      if (result.filter((entry) => entry.kind === kind).length >= wanted) break;
      if (used.has(item.id)) continue;
      result.push(item);
      used.add(item.id);
    }
  }

  return result;
}

/**
 * Builds the items for one exam. AI first, offline bank as the safety net, and
 * a short cache so a retake can reuse a freshly generated set without paying
 * for it twice in the same minute.
 */
export async function buildExamItems(
  blueprint: ExamBlueprint,
  options: { fresh?: boolean } = {},
): Promise<{ items: ExamItem[]; source: 'ai' | 'fallback' }> {
  const key = blueprintKey(blueprint);
  const cached = cache.get(key);
  if (!options.fresh && isFresh(cached)) {
    return { items: cached.items, source: cached.source };
  }

  try {
    const payload = await chatJSON<unknown>(
      [systemMessage(examItemsAgent(blueprint)), userMessage('ولّد العناصر الآن.')],
      { temperature: 0.6, jsonReminder: JSON_ONLY_REMINDER, maxTokens: 2600 },
    );
    const parsed = payloadSchema.parse(payload);
    const items = completeWithFallback(parsed.items as ExamItem[], blueprint);
    if (items.length > 0) {
      cache.set(key, { items, source: 'ai', createdAt: Date.now() });
      return { items, source: 'ai' };
    }
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.warn(`[exam] AI item generation failed (${reason}); using the offline bank`);
  }

  const items = buildFromFallback(blueprint);
  cache.set(key, { items, source: 'fallback', createdAt: Date.now() });
  return { items, source: 'fallback' };
}

export function cachedExamItems(blueprint: ExamBlueprint): ExamItem[] | null {
  const cached = cache.get(blueprintKey(blueprint));
  return isFresh(cached) ? cached.items : null;
}
