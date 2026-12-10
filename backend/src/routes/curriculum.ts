import crypto from 'crypto';
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env';
import { generateLevelLessons, isGenerating } from '../services/curriculumGeneration';
import { AppError, asyncHandler, ok } from '../utils/http';

export const curriculumRouter = Router();

/**
 * The header value is either CURRICULUM_TOKEN or, when that is unset, a value
 * derived from JWT_SECRET so the signing key itself is never sent.
 */
function expectedToken(): string {
  if (env.CURRICULUM_TOKEN) return env.CURRICULUM_TOKEN;
  return crypto.createHmac('sha256', env.JWT_SECRET).update('curriculum-token').digest('hex');
}

function allowed(header: string): boolean {
  const expected = expectedToken();
  const given = header ?? '';
  if (!expected || given.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

const bodySchema = z.object({
  level: z.string().trim().min(2).max(2),
  count: z.coerce.number().int().min(1).max(5).default(3),
  gapMs: z.coerce.number().int().min(0).max(60000).default(4000),
  background: z.coerce.boolean().optional().default(false),
});

/**
 * Writes the next lessons of one level into the database.
 * Guarded by a shared token so it can be triggered from outside without giving
 * anyone an admin account; the level is always filled in plan order.
 */
curriculumRouter.post(
  '/generate',
  asyncHandler(async (req, res) => {
    if (!allowed(req.header('x-curriculum-token') ?? '')) {
      throw new AppError('Not allowed', 403);
    }
    const body = bodySchema.parse(req.body);
    if (body.background) {
      if (isGenerating(body.level)) {
        return ok(res, { started: false, reason: 'A run for this level is already going' }, 202);
      }
      void generateLevelLessons(body.level, body.count, body.gapMs).catch((error) => {
        console.warn('[curriculum] background run failed', error);
      });
      return ok(res, { started: true, level: body.level.toUpperCase(), count: body.count }, 202);
    }
    const summary = await generateLevelLessons(body.level, body.count, body.gapMs);
    return ok(res, summary);
  }),
);

curriculumRouter.get(
  '/plan',
  asyncHandler(async (req, res) => {
    if (!allowed(req.header('x-curriculum-token') ?? '')) {
      throw new AppError('Not allowed', 403);
    }
    return ok(res, { ok: true });
  }),
);
