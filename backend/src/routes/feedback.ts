import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { query } from '../config/db';
import { authenticate } from '../middleware/authenticate';
import { fail, AppError, asyncHandler, ok } from '../utils/http';

export const feedbackRouter = Router();

/**
 * A visitor without an account can still write to us: the landing page footer points
 * here, because a stranger who cannot register must have a real route to a person.
 * It is deliberately tiny - one message, an optional name and address - and limited
 * per network address rather than per account.
 */
const publicLimit = rateLimit({
  windowMs: 60 * 60_000,
  limit: 3,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) => req.ip ?? 'anonymous',
  handler: (_req, res) => {
    fail(res, 'استلمنا كذا رسالة من الشبكة دي في الساعة الأخيرة. جرب تاني بعد شوية.', 429);
  },
});

const publicFeedbackSchema = z.object({
  kind: z.enum(['bug', 'idea', 'other']).default('other'),
  message: z.string().trim().min(3, 'اكتب رسالتك الأول').max(2000),
  name: z.string().trim().max(100).optional().default(''),
  email: z.string().trim().max(255).optional().default(''),
  page: z.string().trim().max(120).optional().default(''),
});

feedbackRouter.post(
  '/public',
  publicLimit,
  asyncHandler(async (req, res) => {
    const body = publicFeedbackSchema.parse(req.body);
    const email = body.email && /.+@.+\..+/.test(body.email) ? body.email.toLowerCase() : null;
    await query(
      `INSERT INTO feedback (user_id, kind, message, page, contact_email, contact_name, source)
       VALUES (NULL, $1, $2, $3, $4, $5, 'public')`,
      [body.kind, body.message, body.page || null, email, body.name || null],
    );
    return ok(res, { received: true });
  }),
);

feedbackRouter.use(authenticate);

/** One learner cannot flood the inbox: five notes a minute is plenty for a person. */
const feedbackLimit = rateLimit({
  windowMs: 60_000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id ?? req.ip ?? 'anonymous',
  handler: (_req, res) => {
    fail(res, 'استلمنا كذا ملاحظة منك في دقيقة. استنى شوية وجرب تاني.', 429);
  },
});

const feedbackSchema = z.object({
  kind: z.enum(['bug', 'idea', 'other']).default('bug'),
  message: z.string().trim().min(3, 'اكتب الملاحظة الأول').max(2000),
  page: z.string().trim().max(120).optional().default(''),
});

interface FeedbackRow {
  id: number;
  kind: string;
  message: string;
  page: string | null;
  status: string;
  created_at: string;
}

function toFeedback(row: FeedbackRow) {
  return {
    id: row.id,
    kind: row.kind,
    message: row.message,
    page: row.page,
    status: row.status,
    createdAt: row.created_at,
  };
}

feedbackRouter.post(
  '/',
  feedbackLimit,
  asyncHandler(async (req, res) => {
    const body = feedbackSchema.parse(req.body);
    const { rows } = await query<FeedbackRow>(
      `INSERT INTO feedback (user_id, kind, message, page)
       VALUES ($1, $2, $3, $4)
       RETURNING id, kind, message, page, status, created_at`,
      [req.user!.id, body.kind, body.message, body.page || null],
    );
    return ok(res, toFeedback(rows[0]), 201);
  }),
);

/** The learner's own notes, newest first, so they can see what they already sent. */
feedbackRouter.get(
  '/mine',
  asyncHandler(async (req, res) => {
    const { rows } = await query<FeedbackRow>(
      `SELECT id, kind, message, page, status, created_at
         FROM feedback
        WHERE user_id = $1
        ORDER BY created_at DESC
        LIMIT 50`,
      [req.user!.id],
    );
    return ok(res, rows.map(toFeedback));
  }),
);

feedbackRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) throw new AppError('Invalid id', 400);
    const { rowCount } = await query('DELETE FROM feedback WHERE id = $1 AND user_id = $2', [
      id,
      req.user!.id,
    ]);
    if (!rowCount) throw new AppError('Not found', 404);
    return ok(res, { deleted: true });
  }),
);
