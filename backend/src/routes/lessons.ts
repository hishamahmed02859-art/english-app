import { Request, Router } from 'express';
import { query } from '../config/db';
import { authenticate } from '../middleware/authenticate';
import { formatTimestamp, lessonSegment } from '../data/videoChapters';
import { buildCurriculumView, findLessonView, LessonView, LevelView } from '../services/curriculum';
import { ensureDailyTasksForUser } from '../services/dailyTasks';
import { toPublicUser } from '../services/users';
import { XP_PER_LESSON, touchActivity } from '../services/progress';
import { TaskRow, UserRow } from '../types/models';
import { AppError, asyncHandler, ok } from '../utils/http';

export const lessonsRouter = Router();

async function loadLesson(req: Request): Promise<{
  view: LessonView;
  levels: LevelView[];
}> {
  const lessonId = Number(req.params.id);
  if (!Number.isInteger(lessonId) || lessonId <= 0) throw new AppError('Invalid lesson id', 400);
  const user = req.user as UserRow;
  const levels = await buildCurriculumView(user);
  const view = findLessonView(levels, lessonId);
  if (!view) throw new AppError('Lesson not found', 404);
  if (!view.unlocked) throw new AppError('This lesson is still locked', 403);
  return { view, levels };
}

function nextLessonId(levels: LevelView[], current: LessonView): number | null {
  const flat = levels.flatMap((level) => level.lessons);
  const index = flat.findIndex((entry) => entry.lesson.id === current.lesson.id);
  if (index === -1 || index + 1 >= flat.length) return null;
  return flat[index + 1].lesson.id;
}

lessonsRouter.get(
  '/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const { view, levels } = await loadLesson(req);
    const lesson = view.lesson;

    // Opening a lesson is what makes it "read": the list can then show done, read
    // and not started as three real states instead of two.
    await query(
      `INSERT INTO user_lesson_progress (user_id, lesson_id, status)
       VALUES ($1, $2, 'in_progress')
       ON CONFLICT (user_id, lesson_id) DO NOTHING`,
      [req.user!.id, lesson.id],
    );

    // A lesson can set more than one task, one per skill it teaches, so all of them
    // are returned and the learner works through them one by one.
    const taskRows = await query<TaskRow>('SELECT * FROM tasks WHERE lesson_id = $1 ORDER BY id ASC', [lesson.id]);
    const progressRows =
      taskRows.rows.length > 0
        ? await query<{ task_id: number; status: string; user_answer: string | null; ai_feedback: string | null }>(
            'SELECT task_id, status, user_answer, ai_feedback FROM user_task_progress WHERE user_id = $1 AND task_id = ANY($2::int[])',
            [req.user!.id, taskRows.rows.map((row) => row.id)],
          )
        : { rows: [] as Array<{ task_id: number; status: string; user_answer: string | null; ai_feedback: string | null }> };
    const taskDetails = taskRows.rows.map((row) => {
      const progress = progressRows.rows.find((entry) => entry.task_id === row.id);
      return {
        id: row.id,
        type: row.type,
        promptAr: row.prompt_ar,
        promptEn: row.prompt_en,
        progress: progress
          ? { status: progress.status, userAnswer: progress.user_answer, aiFeedback: progress.ai_feedback }
          : null,
      };
    });
    const task = taskDetails[0] ?? null;

    const position = await query<{ position: string }>(
      `SELECT position FROM (
         SELECT l.id, ROW_NUMBER() OVER (ORDER BY lv."order" ASC, l."order" ASC) - 1 AS position
           FROM lessons l
           JOIN levels lv ON lv.id = l.level_id
       ) ordered
       WHERE id = $1`,
      [lesson.id],
    );
    const suggestedStartMinute = Number(position.rows[0]?.position ?? 0) * 10;
    // The video's own marks stop at level boundaries, so a lesson's window is the
    // level's span split evenly across its lessons. The player starts at the window's
    // start and stops at its end, and the page says the window is computed.
    const siblings = levels.find((entry) => entry.level.code === view.level.code)?.lessons ?? [];
    const segment = lessonSegment(view.level.code, lesson.order, siblings.length);
    const startSec = segment?.startSeconds ?? 0;
    const endSec = segment?.endSeconds ?? 0;
    return ok(res, {
      lesson: {
        id: lesson.id,
        levelCode: view.level.code,
        titleAr: lesson.title_ar,
        titleEn: lesson.title_en,
        contentAr: lesson.content_ar,
        contentEn: lesson.content_en,
        contentExtraAr: lesson.content_extra_ar ?? '',
        contentExtraEn: lesson.content_extra_en ?? '',
        order: lesson.order,
        status: view.status === 'completed' ? 'completed' : 'in_progress',
        score: view.score,
      },
      video: {
        videoId: lesson.video_id,
        startSec,
        endSec,
        startLabel: formatTimestamp(startSec),
        endLabel: formatTimestamp(endSec),
        isFullVideo: startSec === 0,
        suggestedStartMinute,
        youtubeUrl: `https://www.youtube.com/watch?v=${lesson.video_id}`,
      },
      task,
      tasks: taskDetails,
    });
  }),
);

lessonsRouter.post(
  '/:id/complete',
  authenticate,
  asyncHandler(async (req, res) => {
    const { view, levels } = await loadLesson(req);
    const lessonId = view.lesson.id;
    const alreadyCompleted = view.status === 'completed';

    await query(
      `INSERT INTO user_lesson_progress (user_id, lesson_id, status, score, completed_at)
       VALUES ($1, $2, 'completed', GREATEST($3, 100), NOW())
       ON CONFLICT (user_id, lesson_id)
       DO UPDATE SET status = 'completed',
                     score = GREATEST(user_lesson_progress.score, EXCLUDED.score),
                     completed_at = COALESCE(user_lesson_progress.completed_at, NOW())`,
      [req.user!.id, lessonId, view.score],
    );

    const xpAwarded = alreadyCompleted ? 0 : XP_PER_LESSON;
    const user = await touchActivity(req.user!.id, xpAwarded);

    // Finishing a lesson is what earns the day's tasks, so they are written now and
    // the dashboard has them ready. A failure here never blocks the completion.
    void ensureDailyTasksForUser(req.user!.id, user.current_level).catch((error: unknown) => {
      const reason = error instanceof Error ? error.message : String(error);
      console.warn(`[daily-tasks] could not write tasks after lesson ${lessonId}: ${reason}`);
    });

    return ok(res, {
      lessonId,
      xpAwarded,
      nextLessonId: nextLessonId(levels, view),
      user: toPublicUser(user),
    });
  }),
);
