/**
 * The model sometimes answers with the bare array instead of the { key: [...] }
 * wrapper the prompt asked for. Both are accepted so a shape difference never
 * throws a whole generated batch away into a silent fallback.
 */
export function arrayFromPayload(payload: unknown, key: string): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === 'object') {
    const value = (payload as Record<string, unknown>)[key];
    if (Array.isArray(value)) return value;
  }
  return [];
}

import Groq from 'groq-sdk';
import { AI_NOT_CONFIGURED_MESSAGE, aiConfigured, env } from '../config/env';
import { query } from '../config/db';
import { AppError } from '../utils/http';

export interface AiMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AiOptions {
  temperature?: number;
  /** Hard cap on the answer length. Short features must keep this small: the free tier is shared. */
  maxTokens?: number;
  /** Background work (seed, daily tasks) yields to interactive requests. */
  interactive?: boolean;
}

const TIMEOUT_MS = 30_000;
const DEFAULT_MAX_TOKENS = 800;

/**
 * The free tier is one shared budget for the whole account: requests per minute,
 * requests per day, tokens per minute and tokens per day. These counters keep the
 * app inside it, and when the budget is gone we fail fast with a plain message
 * instead of burning the remaining quota on retries.
 */
const BUDGET = {
  requestsPerDay: Number(process.env.AI_RPD_LIMIT ?? 950),
  tokensPerDay: Number(process.env.AI_TPD_LIMIT ?? 190_000),
  tokensPerMinute: Number(process.env.AI_TPM_LIMIT ?? 7_000),
};

/**
 * Background work may only use part of the shared free-tier budget, so a learner
 * asking the tutor a question never waits behind a content batch and never sees
 * a refusal caused by one.
 */
const BATCH_SHARE = {
  tokensPerMinute: Number(process.env.AI_BATCH_TPM_SHARE ?? 0.6),
  tokensPerDay: Number(process.env.AI_BATCH_TPD_SHARE ?? 0.65),
  requestsPerDay: Number(process.env.AI_BATCH_RPD_SHARE ?? 0.6),
};

export const AI_BUSY_MESSAGE =
  'الذكاء الاصطناعي مشغول شوية دلوقتي. جرّب تاني بعد دقيقة، وكل حاجة عملتها محفوظة.\n' +
  'The tutor is busy right now. Try again in a minute - everything you did is saved.';

interface Usage {
  day: string;
  requests: number;
  tokens: number;
  minuteTokens: Array<{ at: number; tokens: number }>;
  lastInteractiveAt: number;
}

const usage: Usage = {
  day: new Date().toISOString().slice(0, 10),
  requests: 0,
  tokens: 0,
  minuteTokens: [],
  lastInteractiveAt: 0,
};

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function rollDay(): void {
  const day = today();
  if (usage.day !== day) {
    usage.day = day;
    usage.requests = 0;
    usage.tokens = 0;
    usage.minuteTokens = [];
    loadedDay = null;
  }
}

let loadedDay: string | null = null;

/**
 * The day's usage is also kept in Postgres. A redeploy or a free-tier restart
 * would otherwise forget everything spent so far today, the guard would let
 * the shared quota run out, and learners would start getting refusals again.
 */
async function ensureUsageLoaded(): Promise<void> {
  rollDay();
  if (loadedDay === usage.day) return;
  loadedDay = usage.day;
  try {
    const saved = await query<{ requests: number; tokens: number }>(
      'SELECT requests, tokens FROM ai_usage WHERE day = $1',
      [usage.day],
    );
    if (saved.rows.length > 0) {
      usage.requests = Math.max(usage.requests, Number(saved.rows[0].requests));
      usage.tokens = Math.max(usage.tokens, Number(saved.rows[0].tokens));
    }
  } catch (error) {
    console.warn('[ai] could not read the saved usage counters', error);
  }
}

function estimateTokens(messages: AiMessage[], maxTokens: number): number {
  const promptChars = messages.reduce((sum, message) => sum + message.content.length, 0);
  return Math.ceil(promptChars / 4) + maxTokens;
}

function minuteTokens(): number {
  const cutoff = Date.now() - 60_000;
  usage.minuteTokens = usage.minuteTokens.filter((entry) => entry.at >= cutoff);
  return usage.minuteTokens.reduce((sum, entry) => sum + entry.tokens, 0);
}

function limits(interactive: boolean) {
  if (interactive) {
    return {
      requestsPerDay: BUDGET.requestsPerDay,
      tokensPerDay: BUDGET.tokensPerDay,
      tokensPerMinute: BUDGET.tokensPerMinute,
    };
  }
  return {
    requestsPerDay: Math.floor(BUDGET.requestsPerDay * BATCH_SHARE.requestsPerDay),
    tokensPerDay: Math.floor(BUDGET.tokensPerDay * BATCH_SHARE.tokensPerDay),
    // Keep a fixed slice of the minute free for a learner turn, and never cap the
    // batch so low that a single lesson request cannot fit inside it.
    tokensPerMinute: Math.max(
      1500,
      Math.min(
        Math.floor(BUDGET.tokensPerMinute * BATCH_SHARE.tokensPerMinute),
        BUDGET.tokensPerMinute - 2500,
      ),
    ),
  };
}

function hasRoom(messages: AiMessage[], maxTokens: number, interactive: boolean): boolean {
  const estimate = estimateTokens(messages, maxTokens);
  const cap = limits(interactive);
  return (
    usage.requests + 1 <= cap.requestsPerDay &&
    usage.tokens + estimate <= cap.tokensPerDay &&
    minuteTokens() + estimate <= cap.tokensPerMinute
  );
}

function reserveBudget(messages: AiMessage[], maxTokens: number, interactive: boolean): void {
  rollDay();
  if (!hasRoom(messages, maxTokens, interactive)) {
    throw new AppError(AI_BUSY_MESSAGE, 503);
  }
}

function recordUsage(messages: AiMessage[], maxTokens: number): void {
  const estimate = estimateTokens(messages, maxTokens);
  usage.requests += 1;
  usage.tokens += estimate;
  usage.minuteTokens.push({ at: Date.now(), tokens: estimate });
  void query(
    `INSERT INTO ai_usage (day, requests, tokens) VALUES ($1, 1, $2)
     ON CONFLICT (day) DO UPDATE
       SET requests = ai_usage.requests + 1, tokens = ai_usage.tokens + $2`,
    [usage.day, estimate],
  ).catch((error) => console.warn('[ai] could not save the usage counters', error));
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

let groqClient: Groq | null = null;

function getGroqClient(): Groq {
  if (!groqClient) {
    groqClient = new Groq({ apiKey: env.GROQ_API_KEY ?? '' });
  }
  return groqClient;
}

/** Once a model is known to be missing on the plan, stop paying for the failure. */
let deadModel: string | null = null;

function isModelError(error: unknown): boolean {
  const text = error instanceof Error ? error.message : String(error);
  return /model_not_found|does not exist|decommissioned|not found/i.test(text);
}

async function callProvider(
  messages: AiMessage[],
  temperature: number,
  maxTokens: number,
  model: string,
): Promise<string> {
  if (!aiConfigured) {
    throw new AppError(AI_NOT_CONFIGURED_MESSAGE, 503);
  }

  if (env.AI_PROVIDER === 'groq') {
    const completion = await getGroqClient().chat.completions.create(
      { model, messages, temperature, max_tokens: maxTokens },
      { signal: AbortSignal.timeout(TIMEOUT_MS) },
    );
    const text = completion.choices[0]?.message?.content ?? '';
    if (!text.trim()) throw new Error('The AI provider returned an empty response');
    return text;
  }

  const response = await fetch(`${env.OPENAI_BASE_URL.replace(/\/+$/, '')}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.OPENAI_API_KEY ?? ''}`,
    },
    body: JSON.stringify({ model, messages, temperature, max_tokens: maxTokens }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`AI provider returned ${response.status}: ${body.slice(0, 300)}`);
  }

  const payload = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  const text = payload.choices?.[0]?.message?.content ?? '';
  if (!text.trim()) throw new Error('The AI provider returned an empty response');
  return text;
}

/**
 * Primary model first. If the provider says the model does not exist on the plan,
 * the secondary model takes over immediately and the dead one is skipped from then on.
 */
async function callWithModelFallback(
  messages: AiMessage[],
  temperature: number,
  maxTokens: number,
): Promise<string> {
  const primary = deadModel === env.AI_MODEL ? env.AI_MODEL_FALLBACK : env.AI_MODEL;
  const order = primary === env.AI_MODEL ? [env.AI_MODEL, env.AI_MODEL_FALLBACK] : [primary, env.AI_MODEL];

  let lastError: unknown = null;
  for (const model of order) {
    try {
      return await callProvider(messages, temperature, maxTokens, model);
    } catch (error) {
      lastError = error;
      if (isModelError(error)) {
        console.warn(`[ai] model ${model} is not available on this plan; switching to the other model`);
        deadModel = model;
        continue;
      }
      throw error;
    }
  }
  throw lastError ?? new Error('No AI model answered');
}

async function completeWithRetry(
  messages: AiMessage[],
  temperature: number,
  maxTokens: number,
): Promise<string> {
  try {
    return await callWithModelFallback(messages, temperature, maxTokens);
  } catch (firstError) {
    const reason = firstError instanceof Error ? firstError.message : String(firstError);
    if (firstError instanceof AppError && /busy/i.test(firstError.message)) throw firstError;
    console.warn(`[ai] attempt 1 failed (${reason}); retrying once`);
    try {
      return await callWithModelFallback(messages, temperature, maxTokens);
    } catch (secondError) {
      const secondReason = secondError instanceof Error ? secondError.message : String(secondError);
      throw new AppError(`AI request failed: ${secondReason}`, 502);
    }
  }
}

export async function chatComplete(
  messages: AiMessage[],
  options: AiOptions = {},
): Promise<string> {
  const temperature = options.temperature ?? 0.7;
  const maxTokens = options.maxTokens ?? DEFAULT_MAX_TOKENS;
  await ensureUsageLoaded();
  if (options.interactive === false) {
    // Background work yields to the learner: it waits for a quiet minute and for
    // room inside its own share of the shared budget instead of failing.
    const quietFor = Date.now() - usage.lastInteractiveAt;
    if (quietFor < 60_000) await sleep(60_000 - quietFor);
    for (let attempt = 0; attempt < 30; attempt += 1) {
      rollDay();
      if (hasRoom(messages, maxTokens, false)) break;
      await sleep(10_000);
    }
  } else {
    usage.lastInteractiveAt = Date.now();
  }
  reserveBudget(messages, maxTokens, options.interactive !== false);
  recordUsage(messages, maxTokens);
  return completeWithRetry(messages, temperature, maxTokens);
}

export function parseJsonResponse<T>(raw: string): T {
  const withoutFences = raw
    .replace(/^\s*```(?:json)?/i, '')
    .replace(/```\s*$/, '')
    .trim();
  const start = withoutFences.indexOf('{');
  const end = withoutFences.lastIndexOf('}');
  const candidate = start >= 0 && end > start ? withoutFences.slice(start, end + 1) : withoutFences;
  try {
    return JSON.parse(candidate) as T;
  } catch {
    throw new AppError('The AI response was not valid JSON', 502);
  }
}

/**
 * Asks for JSON. If the first answer cannot be parsed, asks once more with an
 * explicit "plain JSON only" reminder before giving up.
 */
export async function chatJSON<T>(messages: AiMessage[], options: AiOptions & { jsonReminder: string }): Promise<T> {
  const temperature = options.temperature ?? 0.4;
  const raw = await chatComplete(messages, { ...options, temperature });
  try {
    return parseJsonResponse<T>(raw);
  } catch {
    console.warn('[ai] response was not valid JSON; asking once more for plain JSON');
    const retryMessages: AiMessage[] = [...messages, { role: 'user', content: options.jsonReminder }];
    const retryRaw = await chatComplete(retryMessages, { ...options, temperature });
    return parseJsonResponse<T>(retryRaw);
  }
}

export function aiBudgetSnapshot(): { requests: number; tokens: number; minuteTokens: number } {
  return { requests: usage.requests, tokens: usage.tokens, minuteTokens: minuteTokens() };
}

export { aiConfigured };
