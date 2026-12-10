import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/db';
import { aiConfigured, chatJSON } from '../services/aiService';
import { JSON_ONLY_REMINDER, LESSON_CONTENT_AGENT, systemMessage, userMessage } from '../services/prompts';
import { requireAdmin } from '../middleware/admin';
import { authenticate } from '../middleware/authenticate';
import { AppError, asyncHandler, ok } from '../utils/http';

export const adminRouter = Router();

adminRouter.use(authenticate, requireAdmin);

const CEFR = z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);

function parseYouTubeId(input: string): string | null {
  const patterns = [
    /[?&]v=([A-Za-z0-9_-]{11})/,
    /youtu\.be\/([A-Za-z0-9_-]{11})/,
    /\/embed\/([A-Za-z0-9_-]{11})/,
    /\/shorts\/([A-Za-z0-9_-]{11})/,
    /\/live\/([A-Za-z0-9_-]{11})/,
  ];
  for (const pattern of patterns) {
    const match = input.match(pattern);
    if (match) return match[1];
  }
  return /^[A-Za-z0-9_-]{11}$/.test(input.trim()) ? input.trim() : null;
}

async function levelIdFor(code: string): Promise<number> {
  const rows = await query<{ id: number }>('SELECT id FROM levels WHERE code = $1', [code]);
  if (!rows.rows[0]) throw new AppError(`Level ${code} was not found`, 404);
  return rows.rows[0].id;
}

adminRouter.get(
  '/status',
  asyncHandler(async (_req, res) =>
    ok(res, {
      admin: true,
      aiConfigured,
      videos: (await query<{ count: number }>('SELECT COUNT(*)::int AS count FROM videos')).rows[0].count,
    }),
  ),
);

adminRouter.get(
  '/videos',
  asyncHandler(async (_req, res) => {
    const rows = await query(
      `SELECT v.id, v.youtube_id, v.url, v.title, v.notes, v.created_at,
              l.code AS level_code
         FROM videos v
         LEFT JOIN levels l ON l.id = v.level_id
        ORDER BY v.created_at DESC`,
    );
    return ok(
      res,
      rows.rows.map((row) => ({
        id: row.id,
        youtubeId: row.youtube_id,
        url: row.url,
        title: row.title,
        notes: row.notes,
        levelCode: row.level_code,
        createdAt: row.created_at,
      })),
    );
  }),
);

adminRouter.post(
  '/videos',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        url: z.string().min(5),
        title: z.string().max(200).optional(),
        levelCode: CEFR.optional(),
        notes: z.string().max(2000).optional(),
      })
      .parse(req.body);

    const youtubeId = parseYouTubeId(body.url);
    if (!youtubeId) throw new AppError('That link is not a YouTube video link', 400);
    const levelId = body.levelCode ? await levelIdFor(body.levelCode) : null;

    const inserted = await query(
      `INSERT INTO videos (youtube_id, url, title, level_id, notes)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, youtube_id, url, title, notes, created_at`,
      [youtubeId, body.url.trim(), body.title ?? null, levelId, body.notes ?? null],
    );
    return ok(res, {
      id: inserted.rows[0].id,
      youtubeId: inserted.rows[0].youtube_id,
      url: inserted.rows[0].url,
      title: inserted.rows[0].title,
      notes: inserted.rows[0].notes,
      levelCode: body.levelCode ?? null,
      createdAt: inserted.rows[0].created_at,
    });
  }),
);

adminRouter.delete(
  '/videos/:id',
  asyncHandler(async (req, res) => {
    await query('DELETE FROM videos WHERE id = $1', [Number(req.params.id)]);
    return ok(res, { deleted: true });
  }),
);

const lessonBody = z.object({
  levelCode: CEFR,
  titleAr: z.string().min(2).optional(),
  titleEn: z.string().min(2).optional(),
  videoId: z.string().min(1).optional(),
  startSec: z.coerce.number().int().min(0).default(0),
  endSec: z.coerce.number().int().min(0).default(0),
  generate: z.boolean().default(false),
  contentAr: z.string().optional(),
  contentEn: z.string().optional(),
  taskPromptAr: z.string().optional(),
  taskPromptEn: z.string().optional(),
  taskType: z.enum(['writing', 'speaking', 'reading', 'listening', 'quiz']).default('writing'),
  criteria: z.string().optional(),
});

const generatedSchema = z.object({
  title_ar: z.string().min(2),
  title_en: z.string().min(2),
  content_ar: z.string().min(20),
  content_en: z.string().min(20),
  task_prompt_ar: z.string().min(3),
  task_prompt_en: z.string().min(3),
  task_type: z.enum(['writing', 'speaking', 'reading', 'listening', 'quiz']).default('writing'),
  ai_grading_criteria: z.string().min(3),
});

adminRouter.post(
  '/lessons',
  asyncHandler(async (req, res) => {
    const body = lessonBody.parse(req.body);
    const levelId = await levelIdFor(body.levelCode);

    const nextOrder = await query<{ next: number }>(
      'SELECT COALESCE(MAX("order"), 0) + 1 AS next FROM lessons WHERE level_id = $1',
      [levelId],
    );
    const order = nextOrder.rows[0].next;

    let lesson = {
      titleAr: body.titleAr ?? '',
      titleEn: body.titleEn ?? '',
      contentAr: body.contentAr ?? '',
      contentEn: body.contentEn ?? '',
      taskPromptAr: body.taskPromptAr ?? '',
      taskPromptEn: body.taskPromptEn ?? '',
      taskType: body.taskType,
      criteria: body.criteria ?? 'وضوح الإجابة وصحة اللغة / clear answer and correct English',
    };
    let generated = false;

    if (body.generate) {
      if (!aiConfigured) throw new AppError('AI is not configured on this server', 400);
      if (!body.titleAr && !body.titleEn) throw new AppError('Give the lesson a title first', 400);

      const videoRows = body.videoId
        ? await query<{ title: string | null; notes: string | null; youtube_id: string }>(
            'SELECT title, notes, youtube_id FROM videos WHERE youtube_id = $1 OR id::text = $1 LIMIT 1',
            [body.videoId],
          )
        : { rows: [] as Array<{ title: string | null; notes: string | null; youtube_id: string }> };
      const video = videoRows.rows[0];
      const context = [
        video?.title ? `فيديو: ${video.title}` : null,
        video?.notes ? `ملاحظات صاحب التطبيق: ${video.notes}` : null,
        body.startSec ? `المقطع يبدأ من الدقيقة ${Math.floor(body.startSec / 60)}` : null,
        `المستوى ${body.levelCode}`,
      ]
        .filter(Boolean)
        .join('\n');

      const titleAr = body.titleAr ?? body.titleEn ?? 'درس جديد';
      const titleEn = body.titleEn ?? body.titleAr ?? 'New lesson';
      const payload = await chatJSON<unknown>(
        [
          systemMessage(LESSON_CONTENT_AGENT(titleAr, titleEn, context)),
          userMessage('اكتب الدرس الآن بالشكل المطلوب.'),
        ],
        { temperature: 0.6, jsonReminder: JSON_ONLY_REMINDER, maxTokens: 1400, authoring: true, model: 'strong' },
      );
      const parsed = generatedSchema.parse(payload);
      lesson = {
        titleAr: parsed.title_ar,
        titleEn: parsed.title_en,
        contentAr: parsed.content_ar,
        contentEn: parsed.content_en,
        taskPromptAr: parsed.task_prompt_ar,
        taskPromptEn: parsed.task_prompt_en,
        taskType: parsed.task_type,
        criteria: parsed.ai_grading_criteria,
      };
      generated = true;
    }

    if (!lesson.contentAr || !lesson.contentEn || !lesson.taskPromptAr || !lesson.taskPromptEn) {
      throw new AppError('Write the lesson content and the task, or ask the AI to generate them', 400);
    }

    const videoId = body.videoId
      ? (await query<{ youtube_id: string }>(
          'SELECT youtube_id FROM videos WHERE youtube_id = $1 OR id::text = $1 LIMIT 1',
          [body.videoId],
        )).rows[0]?.youtube_id ?? body.videoId
      : undefined;

    const inserted = await query<{ id: number }>(
      `INSERT INTO lessons
         (level_id, title_ar, title_en, content_ar, content_en, video_id,
          video_start_sec, video_end_sec, "order", is_locked, source)
       VALUES ($1,$2,$3,$4,$5,COALESCE($6, 'nSrjNHK6slw'),$7,$8,$9,FALSE,'admin')
       RETURNING id`,
      [
        levelId,
        lesson.titleAr,
        lesson.titleEn,
        lesson.contentAr,
        lesson.contentEn,
        videoId ?? null,
        body.startSec,
        body.endSec,
        order,
      ],
    );

    await query(
      `INSERT INTO tasks (lesson_id, type, prompt_ar, prompt_en, correct_answer, ai_grading_criteria)
       VALUES ($1,$2,$3,$4,NULL,$5)`,
      [inserted.rows[0].id, lesson.taskType, lesson.taskPromptAr, lesson.taskPromptEn, lesson.criteria],
    );

    return ok(res, {
      lessonId: inserted.rows[0].id,
      order,
      levelCode: body.levelCode,
      titleAr: lesson.titleAr,
      titleEn: lesson.titleEn,
      generated,
    });
  }),
);

adminRouter.delete(
  '/lessons/:id',
  asyncHandler(async (req, res) => {
    const rows = await query<{ source: string }>('SELECT source FROM lessons WHERE id = $1', [
      Number(req.params.id),
    ]);
    if (!rows.rows[0]) throw new AppError('Lesson not found', 404);
    if (rows.rows[0].source === 'seed') {
      throw new AppError('Lessons that ship with the curriculum cannot be deleted here', 400);
    }
    await query('DELETE FROM lessons WHERE id = $1', [Number(req.params.id)]);
    return ok(res, { deleted: true });
  }),
);

interface FeedbackAdminRow {
  id: number;
  kind: string;
  message: string;
  page: string | null;
  status: string;
  created_at: string;
  user_name: string;
  user_email: string;
}

/** Everything beta testers sent, newest first, with who sent it. */
adminRouter.get(
  '/feedback',
  asyncHandler(async (_req, res) => {
    const { rows } = await query<FeedbackAdminRow>(
      `SELECT f.id, f.kind, f.message, f.page, f.status, f.created_at,
              u.name AS user_name, u.email AS user_email
         FROM feedback f
         JOIN users u ON u.id = f.user_id
        ORDER BY f.created_at DESC
        LIMIT 200`,
    );
    const counts = await query<{ status: string; count: number }>(
      'SELECT status, COUNT(*)::int AS count FROM feedback GROUP BY status',
    );
    return ok(res, {
      items: rows.map((row) => ({
        id: row.id,
        kind: row.kind,
        message: row.message,
        page: row.page,
        status: row.status,
        createdAt: row.created_at,
        userName: row.user_name,
        userEmail: row.user_email,
      })),
      counts: counts.rows,
    });
  }),
);

adminRouter.patch(
  '/feedback/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const status = z.enum(['new', 'read', 'closed']).parse(req.body?.status);
    if (!Number.isInteger(id)) throw new AppError('Invalid id', 400);
    const { rows } = await query<FeedbackAdminRow>(
      `UPDATE feedback SET status = $2 WHERE id = $1
       RETURNING id, kind, message, page, status, created_at,
                 (SELECT name FROM users WHERE id = feedback.user_id) AS user_name,
                 (SELECT email FROM users WHERE id = feedback.user_id) AS user_email`,
      [id, status],
    );
    const row = rows[0];
    if (!row) throw new AppError('Not found', 404);
    return ok(res, {
      id: row.id,
      kind: row.kind,
      message: row.message,
      page: row.page,
      status: row.status,
      createdAt: row.created_at,
      userName: row.user_name,
      userEmail: row.user_email,
    });
  }),
);
