import { z } from 'zod';
import { query } from '../config/db';
import { CefrLevel } from '../types/models';
import { todayUtc } from '../utils/dates';
import { aiConfigured, chatJSON } from './aiService';
import { DAILY_TASKS_AGENT, JSON_ONLY_REMINDER, systemMessage, userMessage } from './prompts';

const payloadSchema = z.object({
  tasks: z
    .array(
      z.object({
        description_ar: z.string().min(3),
        description_en: z.string().min(3),
        related_lesson_id: z.number().int().nullable().optional(),
      }),
    )
    .min(1),
});

export interface DailyTaskRunResult {
  date: string;
  usersConsidered: number;
  usersSkipped: number;
  tasksCreated: number;
}

/**
 * Generates three short daily tasks per active user (active = seen in the last
 * 7 days) for today, unless that user already has tasks for today.
 */
export async function generateDailyTasksForActiveUsers(): Promise<DailyTaskRunResult> {
  const date = todayUtc();
  const result: DailyTaskRunResult = { date, usersConsidered: 0, usersSkipped: 0, tasksCreated: 0 };

  if (!aiConfigured) {
    console.warn('[daily-tasks] skipped: AI is not configured');
    return result;
  }

  const users = await query<{ id: string; current_level: CefrLevel }>(
    `SELECT id, current_level
       FROM users
      WHERE last_active IS NOT NULL
        AND last_active >= (CURRENT_DATE - INTERVAL '7 days')`,
  );
  result.usersConsidered = users.rows.length;

  for (const user of users.rows) {
    const existing = await query<{ count: string }>(
      'SELECT COUNT(*)::text AS count FROM daily_tasks WHERE user_id = $1 AND due_date = CURRENT_DATE',
      [user.id],
    );
    if (Number(existing.rows[0]?.count ?? '0') > 0) {
      result.usersSkipped += 1;
      continue;
    }

    const lastLesson = await query<{ id: number; title_ar: string; title_en: string }>(
      `SELECT l.id, l.title_ar, l.title_en
         FROM user_lesson_progress p
         JOIN lessons l ON l.id = p.lesson_id
        WHERE p.user_id = $1 AND p.status = 'completed'
        ORDER BY p.completed_at DESC NULLS LAST
        LIMIT 1`,
      [user.id],
    );
    const lastLessonRow = lastLesson.rows[0];
    const lastLessonLabel = lastLessonRow
      ? `${lastLessonRow.title_ar} (${lastLessonRow.title_en})`
      : 'لا يوجد درس مكتمل بعد';

    try {
      const payload = await chatJSON<unknown>(
        [
          systemMessage(DAILY_TASKS_AGENT(user.current_level, lastLessonLabel)),
          userMessage('ولّد المهام اليومية الآن.'),
        ],
        { temperature: 0.6, jsonReminder: JSON_ONLY_REMINDER, interactive: false, maxTokens: 1400 },
      );
      const parsed = payloadSchema.parse(payload);

      for (const task of parsed.tasks.slice(0, 3)) {
        let relatedLessonId: number | null = null;
        if (typeof task.related_lesson_id === 'number') {
          const check = await query<{ id: number }>('SELECT id FROM lessons WHERE id = $1', [
            task.related_lesson_id,
          ]);
          relatedLessonId = check.rows[0]?.id ?? null;
        }
        await query(
          `INSERT INTO daily_tasks (user_id, task_description_ar, task_description_en, due_date, related_lesson_id)
           VALUES ($1, $2, $3, CURRENT_DATE, $4)`,
          [user.id, task.description_ar, task.description_en, relatedLessonId],
        );
        result.tasksCreated += 1;
      }
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      console.warn(`[daily-tasks] generation failed for user ${user.id}: ${reason}`);
      result.usersSkipped += 1;
    }
  }

  return result;
}
