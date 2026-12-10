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
  /**
   * 'strong' sends the call to the big Groq model: grading and long-form feedback.
   * Everything else stays on the small model, which keeps the two daily caps apart.
   */
  model?: 'fast' | 'strong';
  /**
   * Authoring work only: prompts written by the app (lesson and exam items) that
   * carry no learner words. Google's free tier may use prompts to improve its
   * products, so Gemini is reachable from here and nowhere else.
   */
  authoring?: boolean;
}

const TIMEOUT_MS = 30_000;
const DEFAULT_MAX_TOKENS = 800;

/**
 * The free tier is one shared budget for the whole account: requests per minute,
 * requests per day, tokens per minute and tokens per day. These counters keep the
 * app inside it, and when the budget is gone we fail fast with a plain message
 * instead of burning the remaining quota on retries.
 */
/**
 * Groq's free tier gives each chat model its own 200K tokens a day, so the app
 * spreads work across the models it ships with instead of spending one budget.
 * The limits below are Groq's published free-tier numbers for one model; the
 * account-wide guard is scaled by the number of models actually in the pool.
 */
const GROQ_MODEL_POOL = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b'];

/**
 * Groq's free cap is per model, so the pool is spent by task rather than by luck:
 * short work (tutor turns, exam items, one-line explanations) takes the small
 * model, and grading or long-form feedback takes the big one, where its quality
 * shows and its 200k tokens a day go further. This is routing by task, not a way
 * to buy extra quota.
 */
const FAST_MODEL = 'openai/gpt-oss-20b';
const STRONG_MODEL = 'openai/gpt-oss-120b';

function modelPool(): string[] {
  const configured = (process.env.AI_MODELS ?? '')
    .split(',')
    .map((model) => model.trim())
    .filter(Boolean);
  if (env.AI_PROVIDER !== 'groq') return configured.length > 0 ? configured : [env.AI_MODEL];
  const pool = configured.length > 0 ? configured : [env.AI_MODEL, ...GROQ_MODEL_POOL];
  return [...new Set(pool.filter(Boolean))];
}

const PER_MODEL_LIMIT = {
  requestsPerDay: Number(process.env.AI_MODEL_RPD_LIMIT ?? 1000),
  tokensPerDay: Number(process.env.AI_MODEL_TPD_LIMIT ?? 200_000),
  tokensPerMinute: Number(process.env.AI_MODEL_TPM_LIMIT ?? 8_000),
};

interface ModelUsage {
  requests: number;
  tokens: number;
  minuteTokens: Array<{ at: number; tokens: number }>;
  exhaustedDay: string | null;
}

const modelUsage = new Map<string, ModelUsage>();
let rotationCursor = 0;

function modelState(model: string): ModelUsage {
  let state = modelUsage.get(model);
  if (!state) {
    state = { requests: 0, tokens: 0, minuteTokens: [], exhaustedDay: null };
    modelUsage.set(model, state);
  }
  if (state.exhaustedDay && state.exhaustedDay !== today()) {
    state.exhaustedDay = null;
    state.requests = 0;
    state.tokens = 0;
    state.minuteTokens = [];
  }
  return state;
}

function modelMinuteTokens(state: ModelUsage): number {
  const cutoff = Date.now() - 60_000;
  state.minuteTokens = state.minuteTokens.filter((entry) => entry.at >= cutoff);
  return state.minuteTokens.reduce((sum, entry) => sum + entry.tokens, 0);
}

function modelHasRoom(model: string, estimate: number): boolean {
  const state = modelState(model);
  if (state.exhaustedDay) return false;
  return (
    state.requests + 1 <= PER_MODEL_LIMIT.requestsPerDay &&
    state.tokens + estimate <= PER_MODEL_LIMIT.tokensPerDay &&
    modelMinuteTokens(state) + estimate <= PER_MODEL_LIMIT.tokensPerMinute
  );
}

/**
 * The learner's own turn goes to the strongest model in the pool. Background work
 * rotates, so one model running dry never decides whether a learner gets help.
 */
function pickModel(estimate: number, interactive: boolean, model: 'fast' | 'strong' = 'fast'): string {
  const pool = modelPool();
  const preferred = model === 'strong' ? STRONG_MODEL : FAST_MODEL;
  const rest = pool.filter((entry) => entry !== preferred);
  const offset = rotationCursor % Math.max(1, rest.length);
  const rotated = interactive ? rest : [...rest.slice(offset), ...rest.slice(0, offset)];
  const order = [preferred, ...rotated];
  for (const entry of order) {
    if (modelHasRoom(entry, estimate)) return entry;
  }
  throw new AppError(AI_BUSY_MESSAGE, 503);
}

function recordModelUsage(model: string, estimate: number): void {
  const state = modelState(model);
  state.requests += 1;
  state.tokens += estimate;
  state.minuteTokens.push({ at: Date.now(), tokens: estimate });
  rotationCursor += 1;
}

function isRateLimitError(error: unknown): boolean {
  const status = (error as { status?: number } | null)?.status;
  const text = error instanceof Error ? error.message : String(error);
  return status === 429 || /rate limit|too many requests|quota exceeded|429/i.test(text);
}

const poolSize = Math.max(1, modelPool().length);

const BUDGET = {
  requestsPerDay: Number(process.env.AI_RPD_LIMIT ?? 950 * poolSize),
  tokensPerDay: Number(process.env.AI_TPD_LIMIT ?? 190_000 * poolSize),
  tokensPerMinute: Number(process.env.AI_TPM_LIMIT ?? 7_000 * poolSize),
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

function recordUsage(messages: AiMessage[], maxTokens: number, model: string): void {
  const estimate = estimateTokens(messages, maxTokens);
  recordModelUsage(model, estimate);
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
 * Tries the chosen model first, then the rest of the pool. A model that is gone
 * from the plan, or that has spent its own daily budget, is skipped and the next
 * one takes over, so one model's limit never turns into a learner-facing failure.
 */
async function callWithRotation(
  messages: AiMessage[],
  temperature: number,
  maxTokens: number,
  startModel: string,
): Promise<string> {
  const pool = modelPool();
  const start = Math.max(0, pool.indexOf(startModel));
  const order = [...pool.slice(start), ...pool.slice(0, start)];

  let lastError: unknown = null;
  for (const model of order) {
    const state = modelState(model);
    if (state.exhaustedDay) continue;
    try {
      return await callProvider(messages, temperature, maxTokens, model);
    } catch (error) {
      lastError = error;
      if (isModelError(error)) {
        console.warn(`[ai] model ${model} is not available on this plan; skipping it`);
        deadModel = model;
        continue;
      }
      if (isRateLimitError(error)) {
        state.exhaustedDay = today();
        console.warn(`[ai] ${model} has no free capacity left today; moving to the next model`);
        continue;
      }
      throw error;
    }
  }
  throw lastError ?? new AppError(AI_BUSY_MESSAGE, 503);
}

/**
 * Z.ai's free tier measured out small on a real key: one request in flight, a short
 * burst allowance followed by a multi-minute cooldown, a 429 whose body carries
 * error code 1305, no Retry-After and no rate-limit headers, and a reasoning model
 * that spends most of its tokens before it writes the answer. So it runs as a single
 * slot behind the Groq pool: never in parallel, a hard timeout so nothing hangs,
 * its own cooldown, and a log line per call with the tokens and the wait it cost.
 */
const ZAI_TIMEOUT_MS = 45_000;
const ZAI_BUSY_COOLDOWN_MS = 60_000;
/**
 * GLM-4.7-Flash is a reasoning model. Measured in production: a grading prompt with a
 * 1200-token cap spent all 1200 thinking and returned empty content after 19 seconds,
 * so the floor has to leave room for the answer after the thinking.
 */
/**
 * Z.ai is deliberately unreachable: their API terms forbid use in education
 * services and in services directed at under-18s, which is exactly what this app
 * is. The client is kept here, commented out of the provider order below, so it
 * can be switched back on the day those terms change - and not before.
 */
const ZAI_MIN_TOKENS = 3_000;

let zaiInFlight = false;
let zaiBusyUntil = 0;
let zaiSpentDay: string | null = null;

/**
 * The last few calls, in memory, so /api/health can say which provider actually
 * answered. Free tiers fail over silently, and a build log is not always readable
 * in production, so the service reports its own last calls.
 */
export type AiCallRecord = {
  at: string;
  provider: 'groq' | 'cloudflare' | 'gemini' | 'zai' | 'openai';
  model: string;
  task: 'fast' | 'strong';
  chars: number;
  ms: number;
};

const recentAiCalls: AiCallRecord[] = [];

function recordAiCall(entry: AiCallRecord): void {
  recentAiCalls.push(entry);
  if (recentAiCalls.length > 10) recentAiCalls.shift();
}

export function aiCallLog(): AiCallRecord[] {
  return recentAiCalls.slice();
}

function providerOrder(authoring = false): Array<'groq' | 'cloudflare' | 'gemini' | 'zai'> {
  const raw = (process.env.AI_PROVIDER_ORDER ?? env.AI_PROVIDER_ORDER ?? 'groq,zai')
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
  const order = raw.filter((entry): entry is 'groq' | 'cloudflare' | 'gemini' | 'zai' =>
    entry === 'groq' || entry === 'cloudflare' || entry === 'gemini' || entry === 'zai',
  );
  // Z.ai is never offered: its API terms prohibit education services and services
  // for under-18s, so the entry is filtered out even when the config names it.
  const withoutZai = order.filter((provider) => provider !== 'zai');
  const resolved: Array<'groq' | 'cloudflare' | 'gemini' | 'zai'> =
    withoutZai.length > 0 ? withoutZai : ['groq', 'cloudflare', 'gemini'];
  // A learner's own words never leave for a provider that may train on them.
  return authoring ? resolved : resolved.filter((provider) => provider !== 'gemini');
}

function zaiUsable(): boolean {
  return Boolean(env.ZAI_API_KEY) && !zaiInFlight && Date.now() >= zaiBusyUntil && zaiSpentDay !== today();
}

async function callZai(messages: AiMessage[], temperature: number, maxTokens: number): Promise<string> {
  if (!env.ZAI_API_KEY) throw new AppError(AI_NOT_CONFIGURED_MESSAGE, 503);
  if (!zaiUsable()) throw new AppError(AI_BUSY_MESSAGE, 503);

  zaiInFlight = true;
  const started = Date.now();
  try {
    const response = await fetch(`${env.ZAI_BASE_URL.replace(/\/+$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.ZAI_API_KEY}` },
      body: JSON.stringify({
        model: env.ZAI_MODEL,
        messages,
        temperature,
        max_tokens: Math.max(maxTokens, ZAI_MIN_TOKENS),
      }),
      signal: AbortSignal.timeout(ZAI_TIMEOUT_MS),
    });
    const raw = await response.text();
    const waitMs = Date.now() - started;

    if (!response.ok) {
      let code = '';
      try {
        code = String((JSON.parse(raw) as { error?: { code?: unknown } }).error?.code ?? '');
      } catch {
        code = '';
      }
      if (response.status === 429 || code === '1305') {
        zaiBusyUntil = Date.now() + ZAI_BUSY_COOLDOWN_MS;
        console.warn(`[zai] busy (${response.status} code ${code || 'none'}) after ${waitMs}ms; backing off ${ZAI_BUSY_COOLDOWN_MS}ms`);
        throw new AppError(AI_BUSY_MESSAGE, 503);
      }
      throw new Error(`Z.ai returned ${response.status}: ${raw.slice(0, 200)}`);
    }

    const payload = JSON.parse(raw) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
    };
    const text = payload.choices?.[0]?.message?.content ?? '';
    console.log(
      `[zai] model=${env.ZAI_MODEL} tokens_in=${payload.usage?.prompt_tokens ?? '?'} tokens_out=${payload.usage?.completion_tokens ?? '?'} wait_ms=${waitMs} chars=${text.length}`,
    );
    if (!text.trim()) throw new Error('Z.ai returned an empty response');
    return text;
  } catch (error) {
    if (error instanceof Error && /aborted|timeout/i.test(error.message)) {
      zaiBusyUntil = Date.now() + ZAI_BUSY_COOLDOWN_MS;
      console.warn(`[zai] timed out after ${Date.now() - started}ms; backing off ${ZAI_BUSY_COOLDOWN_MS}ms`);
    }
    throw error;
  } finally {
    zaiInFlight = false;
  }
}

/**
 * Gemini's free tier, measured on a real key: 15 requests a minute per model, and the
 * refusal names that number, carries a retryDelay, and answers 10 simultaneous calls
 * from idle without complaint. So it is a per-minute budget rather than a single slot:
 * this keeps its own minute window and waits out the retry delay Google sends.
 */
const GEMINI_TIMEOUT_MS = 60_000;
const GEMINI_REQUESTS_PER_MINUTE = 15;

let geminiMinuteStamps: number[] = [];
let geminiBusyUntil = 0;

function geminiRoomThisMinute(): boolean {
  const cutoff = Date.now() - 60_000;
  geminiMinuteStamps = geminiMinuteStamps.filter((at) => at >= cutoff);
  return geminiMinuteStamps.length < GEMINI_REQUESTS_PER_MINUTE;
}

function geminiUsable(): boolean {
  return Boolean(env.GEMINI_API_KEY) && Date.now() >= geminiBusyUntil && geminiRoomThisMinute();
}

async function callGemini(messages: AiMessage[], temperature: number, maxTokens: number): Promise<string> {
  if (!env.GEMINI_API_KEY) throw new AppError(AI_NOT_CONFIGURED_MESSAGE, 503);
  if (!geminiUsable()) throw new AppError(AI_BUSY_MESSAGE, 503);

  const system = messages.filter((message) => message.role === 'system').map((message) => message.content).join('\n');
  const contents = messages
    .filter((message) => message.role !== 'system')
    .map((message) => ({
      role: message.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: message.content }],
    }));

  geminiMinuteStamps.push(Date.now());
  const started = Date.now();
  try {
    const response = await fetch(
      `${env.GEMINI_BASE_URL.replace(/\/+$/, '')}/models/${env.GEMINI_MODEL}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
          contents,
          generationConfig: { temperature, maxOutputTokens: maxTokens },
        }),
        signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
      },
    );
    const raw = await response.text();
    const waitMs = Date.now() - started;

    if (!response.ok) {
      let message = '';
      let retryMs = 60_000;
      try {
        const parsed = JSON.parse(raw) as {
          error?: { message?: string; details?: Array<{ retryDelay?: string }> };
        };
        message = parsed.error?.message ?? '';
        const retry = parsed.error?.details?.find((detail) => detail.retryDelay)?.retryDelay;
        const seconds = retry ? Number.parseFloat(retry) : NaN;
        if (Number.isFinite(seconds) && seconds > 0) retryMs = Math.min(120_000, seconds * 1_000);
      } catch {
        message = '';
      }
      if (response.status === 429) {
        geminiBusyUntil = Date.now() + retryMs;
        console.warn(`[gemini] quota refused after ${waitMs}ms; backing off ${Math.round(retryMs / 1000)}s`);
        throw new AppError(AI_BUSY_MESSAGE, 503);
      }
      throw new Error(`Gemini returned ${response.status}: ${message || raw.slice(0, 200)}`);
    }

    const payload = JSON.parse(raw) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; totalTokenCount?: number };
    };
    const text = payload.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('') ?? '';
    console.log(
      `[gemini] model=${env.GEMINI_MODEL} tokens_in=${payload.usageMetadata?.promptTokenCount ?? '?'} tokens_out=${payload.usageMetadata?.candidatesTokenCount ?? '?'} wait_ms=${waitMs} chars=${text.length}`,
    );
    if (!text.trim()) throw new Error('Gemini returned an empty response');
    return text;
  } catch (error) {
    if (error instanceof Error && /aborted|timeout/i.test(error.message)) {
      geminiBusyUntil = Date.now() + 30_000;
      console.warn(`[gemini] timed out after ${Date.now() - started}ms; backing off 30s`);
    }
    throw error;
  }
}

/**
 * Cloudflare Workers AI. The free plan gives 10,000 neurons a day, reset at 00:00 UTC,
 * with a hard failure past that (no overage), and 300 text-generation requests a minute.
 * The two llama models are the cheapest text models they publish, and neither is on
 * their paid-only list, so nothing here needs a card.
 */
type CloudflareRunResponse = {
  success?: boolean;
  result?: { response?: string; usage?: { prompt_tokens?: number; completion_tokens?: number } };
  errors?: Array<{ code?: number; message?: string }>;
};

const CLOUDFLARE_TIMEOUT_MS = 60_000;

let cloudflareSpentDay: string | null = null;

function cloudflareUsable(): boolean {
  if (!env.CLOUDFLARE_API_TOKEN || !env.CLOUDFLARE_ACCOUNT_ID) return false;
  if (cloudflareSpentDay && cloudflareSpentDay !== today()) cloudflareSpentDay = null;
  return !cloudflareSpentDay;
}

async function callCloudflare(
  messages: AiMessage[],
  temperature: number,
  maxTokens: number,
  model: 'fast' | 'strong',
): Promise<string> {
  if (!cloudflareUsable()) throw new AppError(AI_BUSY_MESSAGE, 503);
  const modelName = model === 'strong' ? env.CLOUDFLARE_STRONG_MODEL : env.CLOUDFLARE_FAST_MODEL;
  const base = env.CLOUDFLARE_BASE_URL.replace(/\/+$/, '');
  const started = Date.now();
  const response = await fetch(`${base}/accounts/${env.CLOUDFLARE_ACCOUNT_ID}/ai/run/${modelName}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.CLOUDFLARE_API_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messages: messages.map((message) => ({ role: message.role, content: message.content })),
      temperature,
      max_tokens: maxTokens,
    }),
    signal: AbortSignal.timeout(CLOUDFLARE_TIMEOUT_MS),
  });
  const raw = await response.text();
  const waitMs = Date.now() - started;

  let parsed: CloudflareRunResponse | null = null;
  try {
    parsed = JSON.parse(raw) as CloudflareRunResponse;
  } catch {
    parsed = null;
  }

  const errorText = parsed?.errors?.map((entry) => `${entry.code ?? ''} ${entry.message ?? ''}`.trim()).join('; ') ?? '';
  const quotaHit = response.status === 429 || /neuron|quota|daily limit|exceed/i.test(errorText);
  if (quotaHit) {
    // Their free allocation fails hard rather than billing, so the rest of the UTC day
    // goes to the next provider instead of retrying a wall.
    cloudflareSpentDay = today();
    console.warn(`[cloudflare] quota or rate wall after ${waitMs}ms (${response.status} ${errorText.slice(0, 120)}); resting until tomorrow`);
    throw new AppError(AI_BUSY_MESSAGE, 503);
  }
  if (!response.ok || parsed?.success === false) {
    throw new Error(`Cloudflare returned ${response.status}: ${errorText || raw.slice(0, 200)}`);
  }

  const text = parsed?.result?.response ?? '';
  console.log(
    `[cloudflare] model=${modelName} tokens_in=${parsed?.result?.usage?.prompt_tokens ?? '?'} tokens_out=${parsed?.result?.usage?.completion_tokens ?? '?'} wait_ms=${waitMs} chars=${text.length}`,
  );
  if (!text.trim()) throw new Error('Cloudflare returned an empty response');
  return text;
}

/** Walks the configured provider order, so flipping Z.ai to first is a config change. */
async function completeInOrder(
  messages: AiMessage[],
  temperature: number,
  maxTokens: number,
  startModel: string,
  authoring = false,
  model: 'fast' | 'strong' = 'fast',
): Promise<string> {
  let lastError: unknown = null;
  for (const provider of providerOrder(authoring)) {
    if (provider === 'groq') {
      try {
        const started = Date.now();
        const text = await callWithRotation(messages, temperature, maxTokens, startModel);
        recordAiCall({ at: new Date().toISOString(), provider: 'groq', model: startModel, task: model, chars: text.length, ms: Date.now() - started });
        return text;
      } catch (error) {
        lastError = error;
        continue;
      }
    }
    if (provider === 'cloudflare') {
      if (!cloudflareUsable()) continue;
      try {
        const started = Date.now();
        const text = await callCloudflare(messages, temperature, maxTokens, model);
        recordAiCall({
          at: new Date().toISOString(),
          provider: 'cloudflare',
          model: model === 'strong' ? env.CLOUDFLARE_STRONG_MODEL : env.CLOUDFLARE_FAST_MODEL,
          task: model,
          chars: text.length,
          ms: Date.now() - started,
        });
        return text;
      } catch (error) {
        lastError = error;
        continue;
      }
    }
    if (provider === 'gemini') {
      if (!geminiUsable()) continue;
      try {
        const started = Date.now();
        const text = await callGemini(messages, temperature, maxTokens);
        recordAiCall({ at: new Date().toISOString(), provider: 'gemini', model: env.GEMINI_MODEL, task: model, chars: text.length, ms: Date.now() - started });
        return text;
      } catch (error) {
        lastError = error;
        continue;
      }
    }
    if (provider === 'zai') {
      // Unreachable while the terms stand: providerOrder() never yields 'zai'.
      if (!zaiUsable()) continue;
      try {
        return await callZai(messages, temperature, maxTokens);
      } catch (error) {
        lastError = error;
        continue;
      }
    }
  }
  throw lastError ?? new AppError(AI_BUSY_MESSAGE, 503);
}

async function completeWithRetry(
  messages: AiMessage[],
  temperature: number,
  maxTokens: number,
  startModel: string,
  authoring = false,
  model: 'fast' | 'strong' = 'fast',
): Promise<string> {
  try {
    return await completeInOrder(messages, temperature, maxTokens, startModel, authoring, model);
  } catch (firstError) {
    const reason = firstError instanceof Error ? firstError.message : String(firstError);
    if (firstError instanceof AppError && /busy/i.test(firstError.message)) throw firstError;
    console.warn(`[ai] attempt 1 failed (${reason}); retrying once`);
    try {
      const estimate = estimateTokens(messages, maxTokens);
      return await completeInOrder(messages, temperature, maxTokens, pickModel(estimate, true, model), authoring, model);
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
  const groqFirst = providerOrder(options.authoring === true)[0] === 'groq';
  if (groqFirst && options.interactive === false) {
    // Background work yields to the learner: it waits for a quiet minute and for
    // room inside its own share of the shared budget instead of failing.
    const quietFor = Date.now() - usage.lastInteractiveAt;
    if (quietFor < 60_000) await sleep(60_000 - quietFor);
    for (let attempt = 0; attempt < 30; attempt += 1) {
      rollDay();
      if (hasRoom(messages, maxTokens, false)) break;
      await sleep(10_000);
    }
  } else if (groqFirst) {
    usage.lastInteractiveAt = Date.now();
  }
  const preferred: 'fast' | 'strong' = options.model === 'strong' ? 'strong' : 'fast';
  const model = pickModel(estimateTokens(messages, maxTokens), options.interactive !== false, preferred);
  if (groqFirst) {
    reserveBudget(messages, maxTokens, options.interactive !== false);
    recordUsage(messages, maxTokens, model);
  }
  console.log(
    `[ai] model=${model} task=${preferred} tokens=${estimateTokens(messages, maxTokens)} authoring=${options.authoring === true}`,
  );
  return completeWithRetry(messages, temperature, maxTokens, model, options.authoring === true, preferred);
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

export function aiBudgetSnapshot(): {
  requests: number;
  tokens: number;
  minuteTokens: number;
  models: Array<{ model: string; requests: number; tokens: number; exhausted: boolean }>;
} {
  return {
    requests: usage.requests,
    tokens: usage.tokens,
    minuteTokens: minuteTokens(),
    models: modelPool().map((model) => {
      const state = modelState(model);
      return {
        model,
        requests: state.requests,
        tokens: state.tokens,
        exhausted: Boolean(state.exhaustedDay),
      };
    }),
  };
}

export { aiConfigured };
