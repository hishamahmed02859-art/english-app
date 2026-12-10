import { randomUUID } from 'crypto';
import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/db';
import { authenticate } from '../middleware/authenticate';
import { aiRateLimit } from '../middleware/rateLimit';
import { chatJSON } from '../services/aiService';
import {
  JSON_ONLY_REMINDER,
  ROLEPLAY_FEEDBACK_AGENT,
  ROLEPLAY_SCENARIO_AGENT,
  ROLEPLAY_TURN_AGENT,
  systemMessage,
  userMessage,
} from '../services/prompts';
import {
  ROLEPLAY_FIELDS,
  RoleplayScenarioPayload,
  RoleplayTurnPayload,
  fieldLabel,
} from '../services/roleplay';
import { AppError, asyncHandler, ok } from '../utils/http';

export const roleplayRouter = Router();

roleplayRouter.use(authenticate, aiRateLimit);

type RoleplayMode = 'work' | 'interview';

interface SessionRow {
  id: number;
  user_id: string;
  session_id: string;
  field: string;
  mode: RoleplayMode;
  scenario_ar: string;
  scenario_en: string;
  ai_role_ar: string;
  ai_role_en: string;
  user_role_ar: string;
  user_role_en: string;
  feedback: unknown | null;
  created_at: string;
}

interface MessageRow {
  id: number;
  role: 'user' | 'assistant';
  message: string;
  created_at: string;
}

const scenarioSchema = z.object({
  scenario_ar: z.string().min(5).max(1200),
  scenario_en: z.string().min(5).max(1200),
  ai_role_ar: z.string().min(2).max(400),
  ai_role_en: z.string().min(2).max(400),
  user_role_ar: z.string().min(2).max(400),
  user_role_en: z.string().min(2).max(400),
  opening_en: z.string().min(5).max(1200),
});

const turnSchema = z.object({
  reply: z.string().min(2),
  translation_ar: z.string().default(''),
  correction_ar: z.string().nullable().optional(),
  correction_en: z.string().nullable().optional(),
  suggestion_ar: z.string().default(''),
});

const feedbackSchema = z.object({
  overall_ar: z.string().min(5),
  score_label: z.enum(['ممتاز', 'جيد جدًا', 'يحتاج تحسين']),
  strengths_ar: z.array(z.string()).default([]),
  improvements_ar: z.array(z.string()).default([]),
  corrections: z
    .array(z.object({ original: z.string(), corrected: z.string(), note_ar: z.string().default('') }))
    .default([]),
  next_steps_ar: z.array(z.string()).default([]),
});

async function loadSession(userId: string, sessionId: string): Promise<SessionRow> {
  const rows = await query<SessionRow>(
    'SELECT * FROM roleplay_sessions WHERE user_id = $1 AND session_id = $2',
    [userId, sessionId],
  );
  const session = rows.rows[0];
  if (!session) throw new AppError('Role-play session not found', 404);
  return session;
}

async function loadMessages(userId: string, sessionId: string): Promise<MessageRow[]> {
  const rows = await query<MessageRow>(
    `SELECT id, role, message, created_at FROM conversations
      WHERE user_id = $1 AND session_id = $2
      ORDER BY created_at ASC, id ASC`,
    [userId, sessionId],
  );
  return rows.rows;
}

function transcriptOf(messages: MessageRow[]): string {
  return messages
    .map((row) => `${row.role === 'assistant' ? 'Interviewer' : 'Learner'}: ${row.message}`)
    .join('\n');
}

roleplayRouter.get(
  '/fields',
  asyncHandler(async (_req, res) => ok(res, ROLEPLAY_FIELDS)),
);

const startSchema = z.object({
  field: z.string().trim().min(2).max(60),
  mode: z.enum(['work', 'interview']).default('work'),
  goal: z.string().trim().max(300).optional().default(''),
});

roleplayRouter.post(
  '/start',
  asyncHandler(async (req, res) => {
    const body = startSchema.parse(req.body);
    const user = req.user!;
    const field = fieldLabel(body.field);

    const payload = await chatJSON<unknown>(
      [
        systemMessage(ROLEPLAY_SCENARIO_AGENT(field, user.current_level, body.goal, body.mode)),
        userMessage('اقترح السيناريو الآن.'),
      ],
      { temperature: 0.8, jsonReminder: JSON_ONLY_REMINDER },
    );
    const scenario: RoleplayScenarioPayload = scenarioSchema.parse(payload);

    const sessionId = randomUUID();
    await query(
      `INSERT INTO roleplay_sessions
        (user_id, session_id, field, mode, scenario_ar, scenario_en, ai_role_ar, ai_role_en, user_role_ar, user_role_en)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        user.id,
        sessionId,
        body.field,
        body.mode,
        scenario.scenario_ar,
        scenario.scenario_en,
        scenario.ai_role_ar,
        scenario.ai_role_en,
        scenario.user_role_ar,
        scenario.user_role_en,
      ],
    );
    await query(
      `INSERT INTO conversations (user_id, session_id, role, message) VALUES ($1,$2,'assistant',$3)`,
      [user.id, sessionId, scenario.opening_en],
    );

    return ok(res, {
      sessionId,
      field: body.field,
      mode: body.mode,
      scenario: {
        ar: scenario.scenario_ar,
        en: scenario.scenario_en,
        aiRoleAr: scenario.ai_role_ar,
        aiRoleEn: scenario.ai_role_en,
        userRoleAr: scenario.user_role_ar,
        userRoleEn: scenario.user_role_en,
      },
      opening: scenario.opening_en,
    });
  }),
);

const messageSchema = z.object({
  message: z.string().trim().min(1, 'Say something first').max(2000),
});

roleplayRouter.post(
  '/:sessionId/message',
  asyncHandler(async (req, res) => {
    const body = messageSchema.parse(req.body);
    const user = req.user!;
    const session = await loadSession(user.id, req.params.sessionId);
    const messages = await loadMessages(user.id, session.session_id);

    const payload = await chatJSON<unknown>(
      [
        systemMessage(
          ROLEPLAY_TURN_AGENT(
            fieldLabel(session.field),
            user.current_level,
            session.scenario_en,
            session.ai_role_en,
            session.user_role_en,
            transcriptOf(messages),
            body.message,
            session.mode,
          ),
        ),
        userMessage('رد الآن بالشكل المطلوب.'),
      ],
      { temperature: 0.7, jsonReminder: JSON_ONLY_REMINDER, maxTokens: 600 },
    );
    const turn: RoleplayTurnPayload = turnSchema.parse(payload);

    await query(
      `INSERT INTO conversations (user_id, session_id, role, message) VALUES ($1,$2,'user',$3)`,
      [user.id, session.session_id, body.message],
    );
    await query(
      `INSERT INTO conversations (user_id, session_id, role, message) VALUES ($1,$2,'assistant',$3)`,
      [user.id, session.session_id, turn.reply],
    );

    return ok(res, {
      reply: turn.reply,
      translationAr: turn.translation_ar,
      correctionAr: turn.correction_ar ?? null,
      correctionEn: turn.correction_en ?? null,
      suggestionAr: turn.suggestion_ar,
    });
  }),
);

roleplayRouter.post(
  '/:sessionId/feedback',
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const session = await loadSession(user.id, req.params.sessionId);
    const messages = await loadMessages(user.id, session.session_id);
    const learnerTurns = messages.filter((row) => row.role === 'user').length;
    if (learnerTurns < 2) {
      throw new AppError('Answer at least two questions before asking for feedback', 400);
    }

    const payload = await chatJSON<unknown>(
      [
        systemMessage(
          ROLEPLAY_FEEDBACK_AGENT(
            fieldLabel(session.field),
            user.current_level,
            session.mode,
            transcriptOf(messages),
          ),
        ),
        userMessage('قيّم الأداء الآن بالشكل المطلوب.'),
      ],
      { temperature: 0.5, jsonReminder: JSON_ONLY_REMINDER },
    );
    const feedback = feedbackSchema.parse(payload);

    await query('UPDATE roleplay_sessions SET feedback = $3 WHERE user_id = $1 AND session_id = $2', [
      user.id,
      session.session_id,
      JSON.stringify(feedback),
    ]);

    return ok(res, feedback);
  }),
);

roleplayRouter.get(
  '/:sessionId/history',
  asyncHandler(async (req, res) => {
    const session = await loadSession(req.user!.id, req.params.sessionId);
    const messages = await loadMessages(req.user!.id, session.session_id);
    return ok(res, {
      session: {
        sessionId: session.session_id,
        field: session.field,
        mode: session.mode,
        scenarioAr: session.scenario_ar,
        scenarioEn: session.scenario_en,
        aiRoleAr: session.ai_role_ar,
        aiRoleEn: session.ai_role_en,
        userRoleAr: session.user_role_ar,
        userRoleEn: session.user_role_en,
      },
      messages: messages.map((row) => ({
        id: row.id,
        role: row.role,
        content: row.message,
        createdAt: new Date(row.created_at).toISOString(),
      })),
      feedback: session.feedback ?? null,
    });
  }),
);

roleplayRouter.get(
  '/sessions',
  asyncHandler(async (req, res) => {
    const rows = await query<SessionRow>(
      `SELECT * FROM roleplay_sessions WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20`,
      [req.user!.id],
    );
    return ok(
      res,
      rows.rows.map((row) => ({
        sessionId: row.session_id,
        field: row.field,
        mode: row.mode,
        scenarioAr: row.scenario_ar,
        scenarioEn: row.scenario_en,
        createdAt: new Date(row.created_at).toISOString(),
      })),
    );
  }),
);
