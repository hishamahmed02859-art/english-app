import { Router } from 'express';
import { query } from '../config/db';
import { authenticate } from '../middleware/authenticate';
import { toPublicUser } from '../services/users';
import { asyncHandler, ok } from '../utils/http';

export const profileRouter = Router();

profileRouter.use(authenticate);

interface LevelRow {
  id: number;
  code: string;
  title_ar: string;
  title_en: string;
}

interface LessonProgressRow {
  id: number;
  title_ar: string;
  title_en: string;
  order: number;
  is_locked: boolean;
  status: string | null;
  completed_at: string | null;
}

interface PracticeRow {
  kind: string;
  attempts: number;
  last_score: number;
  last_total: number;
  best_score: number;
  best_total: number;
  last_at: string | null;
}

interface PlacementRow {
  level_determined: string;
  details: unknown;
  created_at: string;
}

interface ActivityRow {
  day: string;
  lessons: number;
  practice: number;
  tasks: number;
}

/** Everything the account dashboard shows, read from what the app already records. */
profileRouter.get(
  '/overview',
  asyncHandler(async (req, res) => {
    const user = req.user!;

    const levelRows = await query<LevelRow>(
      'SELECT id, code, title_ar, title_en FROM levels WHERE code = $1',
      [user.current_level],
    );
    const level = levelRows.rows[0] ?? null;

    const [lessons, practice, placement, totals, vocab, roleplay, daily, activity] = await Promise.all([
      level
        ? query<LessonProgressRow>(
            `SELECT l.id, l.title_ar, l.title_en, l."order", l.is_locked,
                    p.status, p.completed_at
               FROM lessons l
               LEFT JOIN user_lesson_progress p
                 ON p.lesson_id = l.id AND p.user_id = $1
              WHERE l.level_id = $2
              ORDER BY l."order" ASC`,
            [user.id, level.id],
          )
        : Promise.resolve({ rows: [] as LessonProgressRow[] }),

      query<PracticeRow>(
        `SELECT kind,
                COUNT(*)::int AS attempts,
                (ARRAY_AGG(score ORDER BY created_at DESC))[1] AS last_score,
                (ARRAY_AGG(total ORDER BY created_at DESC))[1] AS last_total,
                MAX(score) AS best_score,
                MAX(total) AS best_total,
                MAX(created_at) AS last_at
           FROM practice_results
          WHERE user_id = $1
          GROUP BY kind
          ORDER BY kind`,
        [user.id],
      ),

      query<PlacementRow>(
        `SELECT level_determined, details, created_at
           FROM placement_results
          WHERE user_id = $1
          ORDER BY created_at DESC
          LIMIT 1`,
        [user.id],
      ),

      query<{
        lessons_completed: number;
        lessons_total: number;
        tasks_completed: number;
        tasks_total: number;
      }>(
        `SELECT
           (SELECT COUNT(*)::int FROM user_lesson_progress WHERE user_id = $1 AND status = 'completed') AS lessons_completed,
           (SELECT COUNT(*)::int FROM lessons) AS lessons_total,
           (SELECT COUNT(*)::int FROM user_task_progress WHERE user_id = $1 AND status = 'completed') AS tasks_completed,
           (SELECT COUNT(*)::int FROM tasks) AS tasks_total`,
        [user.id],
      ),

      query<{ words: number; due: number }>(
        `SELECT COUNT(*)::int AS words,
                COUNT(*) FILTER (WHERE next_review_date <= CURRENT_DATE)::int AS due
           FROM vocabulary
          WHERE user_id = $1`,
        [user.id],
      ),

      query<{ sessions: number; last_at: string | null }>(
        `SELECT COUNT(*)::int AS sessions, MAX(created_at) AS last_at
           FROM roleplay_sessions
          WHERE user_id = $1`,
        [user.id],
      ),

      query<{ done: number; total: number }>(
        `SELECT COUNT(*) FILTER (WHERE status = 'completed')::int AS done,
                COUNT(*)::int AS total
           FROM daily_tasks
          WHERE user_id = $1 AND due_date = CURRENT_DATE`,
        [user.id],
      ),

      query<ActivityRow>(
        `WITH days AS (
           SELECT generate_series(CURRENT_DATE - INTERVAL '13 days', CURRENT_DATE, INTERVAL '1 day')::date AS day
         )
         SELECT to_char(d.day, 'YYYY-MM-DD') AS day,
                COALESCE(l.n, 0)::int AS lessons,
                COALESCE(p.n, 0)::int AS practice,
                COALESCE(t.n, 0)::int AS tasks
           FROM days d
           LEFT JOIN (
             SELECT completed_at::date AS day, COUNT(*) AS n
               FROM user_lesson_progress
              WHERE user_id = $1 AND completed_at IS NOT NULL
              GROUP BY 1
           ) l ON l.day = d.day
           LEFT JOIN (
             SELECT created_at::date AS day, COUNT(*) AS n
               FROM practice_results
              WHERE user_id = $1
              GROUP BY 1
           ) p ON p.day = d.day
           LEFT JOIN (
             SELECT completed_at::date AS day, COUNT(*) AS n
               FROM user_task_progress
              WHERE user_id = $1 AND completed_at IS NOT NULL
              GROUP BY 1
           ) t ON t.day = d.day
          ORDER BY d.day ASC`,
        [user.id],
      ),
    ]);

    const lessonRows = lessons.rows;
    const completedInLevel = lessonRows.filter((row) => row.status === 'completed').length;
    const nextLesson = lessonRows.find((row) => row.status !== 'completed' && !row.is_locked) ?? null;

    let placementScore: { correct: number; total: number } | null = null;
    const details = placement.rows[0]?.details;
    if (details && typeof details === 'object') {
      const record = details as Record<string, unknown>;
      const correct = Number(record.correct ?? record.correctCount ?? NaN);
      const total = Number(record.total ?? record.totalQuestions ?? NaN);
      if (Number.isFinite(correct) && Number.isFinite(total) && total > 0) {
        placementScore = { correct, total };
      }
    }

    return ok(res, {
      user: toPublicUser(user),
      level: level
        ? {
            code: level.code,
            titleAr: level.title_ar,
            titleEn: level.title_en,
            totalLessons: lessonRows.length,
            completedLessons: completedInLevel,
          }
        : null,
      lessons: lessonRows.map((row) => ({
        id: row.id,
        titleAr: row.title_ar,
        titleEn: row.title_en,
        order: row.order,
        locked: row.is_locked,
        completed: row.status === 'completed',
      })),
      nextLesson: nextLesson
        ? { id: nextLesson.id, titleAr: nextLesson.title_ar, titleEn: nextLesson.title_en, order: nextLesson.order }
        : null,
      totals: {
        ...totals.rows[0],
        xp: user.xp,
        streakDays: user.streak_days,
        lastActive: user.last_active,
      },
      practice: practice.rows.map((row) => ({
        kind: row.kind,
        attempts: row.attempts,
        lastScore: row.last_score,
        lastTotal: row.last_total,
        bestPercent: row.best_total > 0 ? Math.round((row.best_score / row.best_total) * 100) : 0,
        lastAt: row.last_at,
      })),
      placement: placement.rows[0]
        ? {
            level: placement.rows[0].level_determined,
            takenAt: placement.rows[0].created_at,
            score: placementScore,
          }
        : null,
      vocabulary: vocab.rows[0] ?? { words: 0, due: 0 },
      roleplay: roleplay.rows[0] ?? { sessions: 0, last_at: null },
      dailyTasks: daily.rows[0] ?? { done: 0, total: 0 },
      activity: activity.rows,
    });
  }),
);
