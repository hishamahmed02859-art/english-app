import { z } from 'zod';
import { query } from '../config/db';
import { CefrLevel } from '../types/models';
import { todayUtc } from '../utils/dates';
import { aiConfigured, chatJSON } from './aiService';
import { DAILY_TASKS_AGENT, JSON_ONLY_REMINDER, systemMessage, userMessage } from './prompts';

const taskSchema = z.object({
  description_ar: z.string().min(3),
  description_en: z.string().min(3),
  related_lesson_id: z.number().int().nullable().optional(),
});

/**
 * The model answers either with { tasks: [...] } or with a bare array, and a
 * single bad field used to throw the whole batch away into the offline fallback.
 * Both shapes are accepted and each task is checked on its own.
 */
function readTasks(payload: unknown): Array<z.infer<typeof taskSchema>> {
  const list = Array.isArray(payload)
    ? payload
    : payload && typeof payload === 'object' && Array.isArray((payload as { tasks?: unknown }).tasks)
      ? ((payload as { tasks: unknown[] }).tasks)
      : [];
  const tasks: Array<z.infer<typeof taskSchema>> = [];
  for (const raw of list) {
    const one = taskSchema.safeParse(raw);
    if (one.success) tasks.push(one.data);
  }
  return tasks;
}

export interface DailyTaskRunResult {
  date: string;
  usersConsidered: number;
  usersSkipped: number;
  tasksCreated: number;
}

interface CompletedLesson {
  id: number;
  title_ar: string;
  title_en: string;
}

async function lastCompletedLesson(userId: string): Promise<CompletedLesson | null> {
  const rows = await query<CompletedLesson>(
    `SELECT l.id, l.title_ar, l.title_en
       FROM user_lesson_progress p
       JOIN lessons l ON l.id = p.lesson_id
      WHERE p.user_id = $1 AND p.status = 'completed'
      ORDER BY p.completed_at DESC NULLS LAST
      LIMIT 1`,
    [userId],
  );
  return rows.rows[0] ?? null;
}

async function insertTasks(
  userId: string,
  tasks: Array<{ descriptionAr: string; descriptionEn: string; relatedLessonId: number | null }>,
): Promise<number> {
  let created = 0;
  for (const task of tasks.slice(0, 3)) {
    await query(
      `INSERT INTO daily_tasks (user_id, task_description_ar, task_description_en, due_date, related_lesson_id)
       VALUES ($1, $2, $3, CURRENT_DATE, $4)`,
      [userId, task.descriptionAr, task.descriptionEn, task.relatedLessonId],
    );
    created += 1;
  }
  return created;
}

/**
 * Tasks written from the lesson the learner just finished, used when the AI cannot
 * answer. The learner still gets real work for today, and nothing about the AI is
 * shown to them.
 */
function offlineTasks(lesson: CompletedLesson | null): Array<{
  descriptionAr: string;
  descriptionEn: string;
  relatedLessonId: number | null;
}> {
  const relatedLessonId = lesson?.id ?? null;
  const ar = lesson ? `درس «${lesson.title_ar}»` : 'درسك الأخير';
  const en = lesson ? `the "${lesson.title_en}" lesson` : 'your last lesson';
  return [
    {
      descriptionAr: `راجع ${ar} واكتب 3 جمل جديدة بنفس القاعدة.`,
      descriptionEn: `Review ${en} and write three new sentences with the same rule.`,
      relatedLessonId,
    },
    {
      descriptionAr: `اسمع ${ar} في الفيديو وردّده بصوت عالي 3 مرات.`,
      descriptionEn: `Listen to ${en} in the video and repeat it out loud three times.`,
      relatedLessonId,
    },
    {
      descriptionAr: `أضف 5 كلمات جديدة من ${ar} لبنك مفرداتك.`,
      descriptionEn: `Add five new words from ${en} to your vocabulary bank.`,
      relatedLessonId,
    },
  ];
}

/**
 * Makes sure one learner has tasks for today, creating them when they do not.
 * Called when a lesson is completed and again when the dashboard asks for today's
 * tasks, so a learner who just finished a lesson always finds work waiting.
 */
export async function ensureDailyTasksForUser(userId: string, level: CefrLevel): Promise<number> {
  const existing = await query<{ count: string }>(
    'SELECT COUNT(*)::text AS count FROM daily_tasks WHERE user_id = $1 AND due_date = CURRENT_DATE',
    [userId],
  );
  if (Number(existing.rows[0]?.count ?? '0') > 0) return 0;

  const lesson = await lastCompletedLesson(userId);

  if (aiConfigured) {
    const lastLessonLabel = lesson ? `${lesson.title_ar} (${lesson.title_en})` : 'لا يوجد درس مكتمل بعد';
    try {
      const payload = await chatJSON<unknown>(
        [
          systemMessage(DAILY_TASKS_AGENT(level, lastLessonLabel)),
          userMessage('ولّد المهام اليومية الآن.'),
        ],
        { temperature: 0.6, jsonReminder: JSON_ONLY_REMINDER, interactive: false, maxTokens: 1400 },
      );
      const tasks = [];
      for (const task of readTasks(payload).slice(0, 3)) {
        let relatedLessonId: number | null = lesson?.id ?? null;
        if (typeof task.related_lesson_id === 'number') {
          const check = await query<{ id: number }>('SELECT id FROM lessons WHERE id = $1', [
            task.related_lesson_id,
          ]);
          relatedLessonId = check.rows[0]?.id ?? relatedLessonId;
        }
        tasks.push({
          descriptionAr: task.description_ar,
          descriptionEn: task.description_en,
          relatedLessonId,
        });
      }
      if (tasks.length > 0) return insertTasks(userId, tasks);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      console.warn(`[daily-tasks] AI generation failed for user ${userId} (${reason}); writing tasks from the lesson`);
    }
  }

  return insertTasks(userId, offlineTasks(lesson));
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
    try {
      const created = await ensureDailyTasksForUser(user.id, user.current_level);
      if (created > 0) {
        result.tasksCreated += created;
      } else {
        result.usersSkipped += 1;
      }
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      console.warn(`[daily-tasks] generation failed for user ${user.id}: ${reason}`);
      result.usersSkipped += 1;
    }
  }

  return result;
}
