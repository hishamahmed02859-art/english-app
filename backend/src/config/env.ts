import path from 'path';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(16),
  JWT_EXPIRES_IN: z.string().min(1).default('7d'),
  AI_PROVIDER: z.enum(['groq', 'openai']).default('groq'),
  GROQ_API_KEY: z.string().optional(),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_BASE_URL: z.string().min(1).default('https://api.openai.com/v1'),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_BASE_URL: z.string().min(1).default('https://generativelanguage.googleapis.com/v1beta'),
  GEMINI_MODEL: z.string().min(1).default('gemini-3.5-flash-lite'),
  CLOUDFLARE_ACCOUNT_ID: z.string().optional(),
  CLOUDFLARE_API_TOKEN: z.string().optional(),
  CLOUDFLARE_BASE_URL: z.string().min(1).default('https://api.cloudflare.com/client/v4'),
  CLOUDFLARE_FAST_MODEL: z.string().min(1).default('@cf/meta/llama-3.1-8b-instruct-fp8-fast'),
  CLOUDFLARE_STRONG_MODEL: z.string().min(1).default('@cf/meta/llama-3.3-70b-instruct-fp8-fast'),
  ZAI_API_KEY: z.string().optional(),
  ZAI_BASE_URL: z.string().min(1).default('https://api.z.ai/api/paas/v4'),
  ZAI_MODEL: z.string().min(1).default('glm-4.7-flash'),
  /** Provider order for background work, e.g. "groq,zai". Config only, no code change to flip. */
  // Z.ai is excluded: its API terms forbid education services and under-18 services.
  AI_PROVIDER_ORDER: z.string().min(1).default('groq,cloudflare,gemini'),
  AI_MODEL: z.string().min(1).default('openai/gpt-oss-120b'),
  AI_MODEL_FALLBACK: z.string().min(1).default('qwen/qwen3.8-27b'),
  YOUTUBE_VIDEO_ID: z.string().min(1).default('nSrjNHK6slw'),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:5173'),
  ADMIN_EMAILS: z.string().optional().default(''),
  CURRICULUM_TOKEN: z.string().optional().default(''),
  // Email delivery switch. Empty means the verification and reset flows run but
  // cannot deliver a code, and the API says so instead of failing silently.
  EMAIL_PROVIDER: z.enum(['brevo', 'resend']).optional(),
  EMAIL_API_KEY: z.string().optional().default(''),
  EMAIL_FROM_ADDRESS: z.string().optional().default(''),
  EMAIL_FROM_NAME: z.string().optional().default('English from Zero'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((issue) => `  - ${issue.path.join('.') || '(root)'}: ${issue.message}`)
    .join('\n');
  throw new Error(
    `Invalid environment configuration:\n${issues}\nCopy backend/.env.example to backend/.env and fill in the values.`,
  );
}

const raw = parsed.data;

export const env = {
  ...raw,
  corsOrigins: raw.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0),
};

export const adminEmails = (raw.ADMIN_EMAILS ?? '')
  .split(',')
  .map((entry) => entry.trim().toLowerCase())
  .filter((entry) => entry.length > 0);

export const aiConfigured =
  (raw.AI_PROVIDER === 'groq' ? Boolean(raw.GROQ_API_KEY) : Boolean(raw.OPENAI_API_KEY)) || Boolean(raw.ZAI_API_KEY) || Boolean(raw.GEMINI_API_KEY) || Boolean(raw.CLOUDFLARE_API_TOKEN);

export const emailSenderConfigured = Boolean(raw.EMAIL_PROVIDER && raw.EMAIL_API_KEY && raw.EMAIL_FROM_ADDRESS);

export const EMAIL_NOT_CONFIGURED_MESSAGE =
  'Email delivery is not set up yet, so no code can be sent. The rest of the flow works; a sender key is all that is missing.';

export const AI_NOT_CONFIGURED_MESSAGE =
  'AI is not configured yet: add GROQ_API_KEY (or OPENAI_API_KEY) to the backend environment.';
