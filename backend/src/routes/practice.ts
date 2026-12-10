import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/db';
import { authenticate } from '../middleware/authenticate';
import { aiRateLimit } from '../middleware/rateLimit';
import { buildCurriculumView, findLessonView } from '../services/curriculum';
import { generatePractice, PRACTICE_KINDS, PracticeKind, PracticeSet } from '../services/practice';
import { aiConfigured, chatJSON } from '../services/aiService';
import { JSON_ONLY_REMINDER, systemMessage, userMessage } from '../services/prompts';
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

const explainSchema = z.object({
  kind: z.string().trim().max(20),
  sentence: z.string().trim().max(400).optional(),
  options: z.array(z.string().max(80)).max(8).optional(),
  correctAnswer: z.string().trim().max(200),
  givenAnswer: z.string().trim().max(200),
  word: z.string().trim().max(80).optional(),
  arabic: z.string().trim().max(120).optional(),
});

const EXPLAIN_PROMPT =
  'أنت معلم إنجليزي مصري بتشرح للطالب بالعربي البسيط.\n' +
  'هتوصلك إجابة الطالب والإجابة الصح لسؤال في تمرين. اشرح في سطرين بالكتير:\n' +
  '- ليه إجابته غلط (خطأ محدد: قاعدة أو معنى أو إملاء)\n' +
  '- ليه الإجابة الصح صح\n' +
  'من غير مقدمات ولا ماركداون.\n' +
  'أرجع JSON: {"explanation_ar": "...", "explanation_en": "the same explanation in English"}';

/** Explains a wrong practice answer, so a mistake teaches something. */
practiceRouter.post(
  '/explain',
  aiRateLimit,
  asyncHandler(async (req, res) => {
    const body = explainSchema.parse(req.body);
    if (!aiConfigured) {
      return ok(res, {
        explanationAr: `الإجابة الصحيحة: ${body.correctAnswer}. قارنها بإجابتك: ${body.givenAnswer}.`,
        explanationEn: `The correct answer is "${body.correctAnswer}". Compare it with your answer: "${body.givenAnswer}".`,
      });
    }
    const payload = await chatJSON<{ explanation_ar?: string; explanation_en?: string }>(
      [
        systemMessage(EXPLAIN_PROMPT),
        userMessage(
          [
            `نوع التمرين: ${body.kind}`,
            body.sentence ? `الجملة: ${body.sentence}` : '',
            body.options?.length ? `الاختيارات: ${body.options.join(' | ')}` : '',
            body.word ? `الكلمة: ${body.word}` : '',
            body.arabic ? `معناها: ${body.arabic}` : '',
            `إجابة الطالب: ${body.givenAnswer}`,
            `الإجابة الصحيحة: ${body.correctAnswer}`,
          ]
            .filter(Boolean)
            .join('\n'),
        ),
      ],
      { temperature: 0.3, jsonReminder: JSON_ONLY_REMINDER, maxTokens: 300, interactive: false },
    );
    return ok(res, {
      explanationAr: (payload.explanation_ar ?? '').trim(),
      explanationEn: (payload.explanation_en ?? '').trim(),
    });
  }),
);
