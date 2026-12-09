import Groq from 'groq-sdk';
import { AI_NOT_CONFIGURED_MESSAGE, aiConfigured, env } from '../config/env';
import { AppError } from '../utils/http';

export interface AiMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

const TIMEOUT_MS = 30_000;

let groqClient: Groq | null = null;

function getGroqClient(): Groq {
  if (!groqClient) {
    groqClient = new Groq({ apiKey: env.GROQ_API_KEY ?? '' });
  }
  return groqClient;
}

async function callProvider(messages: AiMessage[], temperature: number): Promise<string> {
  if (!aiConfigured) {
    throw new AppError(AI_NOT_CONFIGURED_MESSAGE, 503);
  }

  if (env.AI_PROVIDER === 'groq') {
    const completion = await getGroqClient().chat.completions.create(
      {
        model: env.AI_MODEL,
        messages,
        temperature,
        max_tokens: 1600,
      },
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
    body: JSON.stringify({ model: env.AI_MODEL, messages, temperature }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`AI provider returned ${response.status}: ${body.slice(0, 300)}`);
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = payload.choices?.[0]?.message?.content ?? '';
  if (!text.trim()) throw new Error('The AI provider returned an empty response');
  return text;
}

/** One retry on failure, 30s timeout per attempt. */
async function completeWithRetry(messages: AiMessage[], temperature: number): Promise<string> {
  try {
    return await callProvider(messages, temperature);
  } catch (firstError) {
    const reason = firstError instanceof Error ? firstError.message : String(firstError);
    console.warn(`[ai] attempt 1 failed (${reason}); retrying once`);
    try {
      return await callProvider(messages, temperature);
    } catch (secondError) {
      const secondReason = secondError instanceof Error ? secondError.message : String(secondError);
      throw new AppError(`AI request failed: ${secondReason}`, 502);
    }
  }
}

export function chatComplete(messages: AiMessage[], temperature = 0.7): Promise<string> {
  return completeWithRetry(messages, temperature);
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
export async function chatJSON<T>(
  messages: AiMessage[],
  options: { temperature?: number; jsonReminder: string },
): Promise<T> {
  const temperature = options.temperature ?? 0.4;
  const raw = await completeWithRetry(messages, temperature);
  try {
    return parseJsonResponse<T>(raw);
  } catch {
    console.warn('[ai] response was not valid JSON; asking once more for plain JSON');
    const retryMessages: AiMessage[] = [
      ...messages,
      { role: 'user', content: options.jsonReminder },
    ];
    const retryRaw = await completeWithRetry(retryMessages, temperature);
    return parseJsonResponse<T>(retryRaw);
  }
}

export { aiConfigured };
