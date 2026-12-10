import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env';
import { generateLevelLessons } from '../services/curriculumGeneration';
import { AppError, asyncHandler, ok } from '../utils/http';

export const curriculumRouter = Router();

const bodySchema = z.object({
  level: z.string().trim().min(2).max(2),
  count: z.coerce.number().int().min(1).max(5).default(3),
  gapMs: z.coerce.number().int().min(0).max(60000).default(8000),
});

/**
 * Writes the next lessons of one level into the database.
 * Guarded by a shared token so it can be triggered from outside without giving
 * anyone an admin account; the level is always filled in plan order.
 */
curriculumRouter.post(
  '/generate',
  asyncHandler(async (req, res) => {
    const token = req.header('x-curriculum-token') ?? '';
    if (!env.CURRICULUM_TOKEN || token !== env.CURRICULUM_TOKEN) {
      throw new AppError('Not allowed', 403);
    }
    const body = bodySchema.parse(req.body);
    const summary = await generateLevelLessons(body.level, body.count, body.gapMs);
    return ok(res, summary);
  }),
);

curriculumRouter.get(
  '/plan',
  asyncHandler(async (req, res) => {
    const token = req.header('x-curriculum-token') ?? '';
    if (!env.CURRICULUM_TOKEN || token !== env.CURRICULUM_TOKEN) {
      throw new AppError('Not allowed', 403);
    }
    return ok(res, { ok: true });
  }),
);
