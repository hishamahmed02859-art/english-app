import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/db';
import { authenticate } from '../middleware/authenticate';
import { aiRateLimit } from '../middleware/rateLimit';
import { buildCurriculumView, findLessonView } from '../services/curriculum';
import { generatePractice, PRACTICE_KINDS, PracticeKind, PracticeSet } from '../services/practice';
import { toPublicUser } from '../services/users';
import { touchActivity } from '../services/progress';
import { CefrLevel, LessonRow, UserRow } from '../types/models';
import { AppError, asyncHandler, ok } from '../utils/http';

export const practiceRouter = Router();

practiceRouter.use(authenticate);

const CACHE_TTL_MS = 30 * 60 * 1000;
const XP_PER_PRACTICE = 10;
const cache = new Map<string, { set: PracticeSet; createdAt: number }>();

function parseKind(value: string): PracticeKind {
  if (!PRACTICE_KINDS.includes(value as PracticeKind)) {
    throw new AppError(`Unknown practice kind: ${value}`, 400);
  }
  return value as PracticeKind;
}

async function loadUnlockedLesson(
  user: UserRow,
  lessonId: number,
): Promise<{ lesson: LessonRow; levelCode: CefrLevel }> {
  const levels = await buildCurriculumView(user);
  const view = findLessonView(levels, lessonId);
  if (!view) throw new AppError('Lesson not found', 404);
  if (!view.unlocked) throw new AppError('This lesson is still locked', 403);
  return { lesson: view.lesson, levelCode: view.level.code };
}

practiceRouter.get(
  '/:kind',
  aiRateLimit,
  asyncHandler(async (req, res) => {
    const kind = parseKind(req.params.kind);
    const lessonId = Number(req.query.lessonId);
    if (!Number.isInteger(lessonId) || lessonId <= 0) throw new AppError('lessonId is required', 400);

    const { lesson, levelCode } = await loadUnlockedLesson(req.user!, lessonId);
    const key = `${lesson.id}:${kind}`;
    const cached = cache.get(key);
    if (cached && Date.now() - cached.createdAt < CACHE_TTL_MS) {
      return ok(res, cached.set);
    }

    const set = await generatePractice(kind, lesson, levelCode);
    cache.set(key, { set, createdAt: Date.now() });
    return ok(res, set);
  }),
);

const submitSchema = z.object({
  lessonId: z.number().int().positive(),
  score: z.number().int().min(0),
  total: z.number().int().positive(),
});

practiceRouter.post(
  '/:kind/submit',
  asyncHandler(async (req, res) => {
    const kind = parseKind(req.params.kind);
    const body = submitSchema.parse(req.body);
    const { lesson } = await loadUnlockedLesson(req.user!, body.lessonId);

    await query(
      `INSERT INTO practice_results (user_id, lesson_id, kind, score, total)
       VALUES ($1, $2, $3, $4, $5)`,
      [req.user!.id, lesson.id, kind, Math.min(body.score, body.total), body.total],
    );

    const today = await query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM practice_results
        WHERE user_id = $1 AND lesson_id = $2 AND kind = $3
          AND created_at >= date_trunc('day', NOW())`,
      [req.user!.id, lesson.id, kind],
    );
    const firstToday = Number(today.rows[0]?.count ?? '0') <= 1;
    const passed = body.score / body.total >= 0.6;
    const xpAwarded = firstToday && passed ? XP_PER_PRACTICE : 0;
    const user = await touchActivity(req.user!.id, xpAwarded);

    return ok(res, { xpAwarded, user: toPublicUser(user) });
  }),
);
