import { z } from 'zod';
import { arrayFromPayload, chatJSON } from '../services/aiService';
import { JSON_ONLY_REMINDER, systemMessage, userMessage } from '../services/prompts';
import { fallbackFor } from './bank';
import type { ExamBlueprint, ExamItemKind } from './config';
import { examKindAgent } from './prompts';
import type { ExamItem } from './types';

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
  level: z.enum(['A0', 'A1', 'A2', 'B1', 'B2', 'C1']),
  prompt: z.string().min(5),
  options: z.array(z.string().min(1)).length(4),
  correctIndex: z.number().int().min(0).max(3),
  skill: z.enum(['grammar', 'vocabulary', 'reading']),
});

const spokenSchema = z.object({
  id: z.string().min(1),
  kind: z.literal('spoken'),
  level: z.enum(['A0', 'A1', 'A2', 'B1', 'B2', 'C1']),
  prompt: z.string().min(5),
  hintAr: z.string().min(2),
  keyPoints: z.array(z.string().min(1)).min(1).max(6),
});

const listenSchema = z.object({
  id: z.string().min(1),
  kind: z.literal('listen_write'),
  level: z.enum(['A0', 'A1', 'A2', 'B1', 'B2', 'C1']),
  audioText: z.string().min(5),
  answerText: z.string().min(5),
  hintAr: z.string().min(2),
});

const itemSchema = z.discriminatedUnion('kind', [mcqSchema, spokenSchema, listenSchema]);

/**
 * One small request per kind. A single request for the whole exam used to run
 * past the answer cap and come back as broken JSON, which read as "the exam is
 * broken" when the offline bank quietly took over.
 */
const MAX_TOKENS_BY_KIND: Record<ExamItemKind, number> = {
  mcq: 1300,
  spoken: 900,
  listen_write: 800,
};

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
function takeForKind(items: ExamItem[], kind: ExamItemKind, count: number, levels: string[]): ExamItem[] {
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
  for (const item of items) {
    if (picked.length >= count) break;
    if (item.kind === kind && !used.has(item.id)) {
      picked.push(item);
      used.add(item.id);
    }
  }
  return picked.slice(0, count);
}

function fallbackPool(levels: string[], kind: ExamItemKind): ExamItem[] {
  return levels.flatMap((level) => {
    const bank = fallbackFor(level as Parameters<typeof fallbackFor>[0]);
    if (kind === 'mcq') return bank.mcq as ExamItem[];
    if (kind === 'spoken') return bank.spoken as ExamItem[];
    return bank.listen_write as ExamItem[];
  });
}

function buildFromFallback(blueprint: ExamBlueprint): ExamItem[] {
  const levels = blueprint.levels.map((entry) => entry.level);
  return (['mcq', 'spoken', 'listen_write'] as ExamItemKind[]).flatMap((kind) =>
    takeForKind(fallbackPool(levels, kind), kind, blueprint.counts[kind], levels),
  );
}

function topUp(chosen: ExamItem[], kind: ExamItemKind, wanted: number, levels: string[]): ExamItem[] {
  const used = new Set(chosen.map((item) => item.id));
  const filled = [...chosen];
  for (const item of fallbackPool(levels, kind)) {
    if (filled.length >= wanted) break;
    if (used.has(item.id)) continue;
    filled.push(item);
    used.add(item.id);
  }
  return filled.slice(0, wanted);
}

async function generateKind(blueprint: ExamBlueprint, kind: ExamItemKind): Promise<ExamItem[]> {
  const payload = await chatJSON<unknown>(
    [systemMessage(examKindAgent(blueprint, kind)), userMessage('ولّد العناصر الآن.')],
    { temperature: 0.6, jsonReminder: JSON_ONLY_REMINDER, maxTokens: MAX_TOKENS_BY_KIND[kind], authoring: true },
  );
  const items: ExamItem[] = [];
  for (const raw of arrayFromPayload(payload, 'items')) {
    const one = itemSchema.safeParse(raw);
    if (one.success && one.data.kind === kind) items.push(one.data as ExamItem);
  }
  return items;
}

/**
 * Builds the items for one exam: one AI request per kind, the offline bank as
 * the safety net per kind, and a short cache so a retake does not pay twice.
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

  const levels = blueprint.levels.map((entry) => entry.level);
  const items: ExamItem[] = [];
  let anyFromAi = false;

  for (const kind of ['mcq', 'spoken', 'listen_write'] as ExamItemKind[]) {
    const wanted = blueprint.counts[kind];
    if (wanted <= 0) continue;
    let generated: ExamItem[] = [];
    try {
      generated = takeForKind(await generateKind(blueprint, kind), kind, wanted, levels);
      if (generated.length > 0) anyFromAi = true;
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      console.warn(`[exam] AI ${kind} generation failed (${reason}); using the offline bank for it`);
    }
    items.push(...topUp(generated, kind, wanted, levels));
  }

  const source: 'ai' | 'fallback' = anyFromAi ? 'ai' : 'fallback';
  cache.set(key, { items, source, createdAt: Date.now() });
  return { items, source };
}

export function cachedExamItems(blueprint: ExamBlueprint): ExamItem[] | null {
  const cached = cache.get(blueprintKey(blueprint));
  return isFresh(cached) ? cached.items : null;
}
