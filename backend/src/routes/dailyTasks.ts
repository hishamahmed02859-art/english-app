import { Router } from 'express';
import { query } from '../config/db';
import { authenticate } from '../middleware/authenticate';
import { ensureDailyTasksForUser } from '../services/dailyTasks';
import { AppError, asyncHandler, ok } from '../utils/http';

export const dailyTasksRouter = Router();

dailyTasksRouter.use(authenticate);

interface DailyTaskRow {
  id: number;
  user_id: string;
  task_description_ar: string;
  task_description_en: string;
  due_date: string;
  status: 'pending' | 'completed';
  related_lesson_id: number | null;
  created_at: string;
}

function toPublic(row: DailyTaskRow) {
  return {
    id: row.id,
    descriptionAr: row.task_description_ar,
    descriptionEn: row.task_description_en,
    dueDate: row.due_date,
    status: row.status,
    relatedLessonId: row.related_lesson_id,
  };
}

dailyTasksRouter.get(
  '/today',
  asyncHandler(async (req, res) => {
    const read = () =>
      query<DailyTaskRow>(
        `SELECT * FROM daily_tasks
          WHERE user_id = $1 AND due_date = CURRENT_DATE
          ORDER BY status ASC, id ASC`,
        [req.user!.id],
      );

    let rows = await read();
    if (rows.rows.length === 0) {
      // Nothing yet today: write today's tasks now rather than showing an empty card.
      try {
        await ensureDailyTasksForUser(req.user!.id, req.user!.current_level);
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        console.warn(`[daily-tasks] on-demand generation failed: ${reason}`);
      }
      rows = await read();
    }
    return ok(res, rows.rows.map(toPublic));
  }),
);

dailyTasksRouter.post(
  '/:id/complete',
  asyncHandler(async (req, res) => {
    const taskId = Number(req.params.id);
    if (!Number.isInteger(taskId) || taskId <= 0) throw new AppError('Invalid task id', 400);

    const updated = await query<DailyTaskRow>(
      `UPDATE daily_tasks
          SET status = 'completed'
        WHERE id = $1 AND user_id = $2
        RETURNING *`,
      [taskId, req.user!.id],
    );
    const row = updated.rows[0];
    if (!row) throw new AppError('Daily task not found', 404);
    return ok(res, toPublic(row));
  }),
);
