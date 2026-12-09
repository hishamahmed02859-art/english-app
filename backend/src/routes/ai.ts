import { randomUUID } from 'crypto';
import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/db';
import { authenticate } from '../middleware/authenticate';
import { aiRateLimit } from '../middleware/rateLimit';
import { chatJSON } from '../services/aiService';
import {
  BILINGUAL_TUTOR_AGENT,
  CONVERSATION_OPENING_REQUEST,
  JSON_ONLY_REMINDER,
  systemMessage,
  userMessage,
} from '../services/prompts';
import { AppError, asyncHandler, ok } from '../utils/http';

export const aiRouter = Router();

aiRouter.use(authenticate, aiRateLimit);

interface ConversationRow {
  id: number;
  session_id: string;
  role: 'user' | 'assistant';
  message: string;
  created_at: string;
}

const HISTORY_LIMIT = 20;

const tutorReplySchema = z.object({
  reply_en: z.string().min(1),
  reply_ar: z.string().default(''),
  correction_en: z.string().nullable().optional(),
  correction_ar: z.string().nullable().optional(),
  question_en: z.string().default(''),
});

type TutorReply = z.infer<typeof tutorReplySchema>;

function renderMessage(reply: TutorReply): string {
  const question = reply.question_en.trim();
  const alreadyIncluded =
    question.length > 0 && reply.reply_en.toLowerCase().includes(question.toLowerCase());
  return [reply.reply_en, alreadyIncluded ? '' : question, reply.reply_ar]
    .filter((part) => part.trim().length > 0)
    .join('\n');
}

function toPayload(reply: TutorReply) {
  return {
    en: reply.reply_en,
    ar: reply.reply_ar,
    questionEn: reply.question_en,
    correctionEn: reply.correction_en ?? null,
    correctionAr: reply.correction_ar ?? null,
    text: renderMessage(reply),
  };
}

aiRouter.post(
  '/chat/start',
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const sessionId = randomUUID();

    const payload = await chatJSON<unknown>(
      [
        systemMessage(BILINGUAL_TUTOR_AGENT(user.current_level)),
        userMessage(CONVERSATION_OPENING_REQUEST(user.current_level)),
      ],
      { temperature: 0.7, jsonReminder: JSON_ONLY_REMINDER },
    );
    const reply = tutorReplySchema.parse(payload);

    const inserted = await query<ConversationRow>(
      `INSERT INTO conversations (user_id, session_id, role, message)
       VALUES ($1, $2, 'assistant', $3)
       RETURNING *`,
      [user.id, sessionId, renderMessage(reply)],
    );

    return ok(res, {
      sessionId,
      message: {
        id: inserted.rows[0].id,
        role: 'assistant',
        content: toPayload(reply),
        createdAt: new Date(inserted.rows[0].created_at).toISOString(),
      },
    });
  }),
);

const chatSchema = z.object({
  message: z.string().trim().min(1, 'Write a message first').max(2000),
  sessionId: z.string().uuid('Invalid session id'),
});

aiRouter.post(
  '/chat',
  asyncHandler(async (req, res) => {
    const body = chatSchema.parse(req.body);
    const user = req.user!;

    const history = await query<ConversationRow>(
      `SELECT * FROM conversations
        WHERE user_id = $1 AND session_id = $2
        ORDER BY created_at DESC, id DESC
        LIMIT $3`,
      [user.id, body.sessionId, HISTORY_LIMIT],
    );
    const ordered = history.rows.reverse();

    const payload = await chatJSON<unknown>(
      [
        systemMessage(BILINGUAL_TUTOR_AGENT(user.current_level)),
        ...ordered.map((row) => ({ role: row.role, content: row.message })),
        userMessage(body.message),
      ],
      { temperature: 0.7, jsonReminder: JSON_ONLY_REMINDER },
    );
    const reply = tutorReplySchema.parse(payload);

    await query(
      `INSERT INTO conversations (user_id, session_id, role, message) VALUES ($1, $2, 'user', $3)`,
      [user.id, body.sessionId, body.message],
    );
    const inserted = await query<ConversationRow>(
      `INSERT INTO conversations (user_id, session_id, role, message)
       VALUES ($1, $2, 'assistant', $3)
       RETURNING *`,
      [user.id, body.sessionId, renderMessage(reply)],
    );

    return ok(res, {
      sessionId: body.sessionId,
      reply: toPayload(reply),
      message: {
        id: inserted.rows[0].id,
        role: 'assistant',
        content: toPayload(reply),
        createdAt: new Date(inserted.rows[0].created_at).toISOString(),
      },
    });
  }),
);

aiRouter.get(
  '/chat/:sessionId/history',
  asyncHandler(async (req, res) => {
    const sessionId = req.params.sessionId;
    if (!z.string().uuid().safeParse(sessionId).success) {
      throw new AppError('Invalid session id', 400);
    }
    const rows = await query<ConversationRow>(
      `SELECT * FROM conversations
        WHERE user_id = $1 AND session_id = $2
        ORDER BY created_at ASC, id ASC`,
      [req.user!.id, sessionId],
    );
    return ok(
      res,
      rows.rows.map((row) => ({
        id: row.id,
        role: row.role,
        content: row.message,
        createdAt: new Date(row.created_at).toISOString(),
      })),
    );
  }),
);
