import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/db';
import { authenticate } from '../middleware/authenticate';
import { chatComplete } from '../services/aiService';
import { buildCurriculumView, findLessonView } from '../services/curriculum';
import { XP_PER_TASK, touchActivity } from '../services/progress';
import { systemMessage, TASK_GRADING_AGENT } from '../services/prompts';
import { toPublicUser } from '../services/users';
import { TaskRow } from '../types/models';
import { AppError, asyncHandler, ok } from '../utils/http';

export const tasksRouter = Router();

const submitSchema = z.object({
  answer: z.string().trim().min(1, 'Write an answer first').max(4000),
});

tasksRouter.post(
  '/:id/submit',
  authenticate,
  asyncHandler(async (req, res) => {
    const taskId = Number(req.params.id);
    if (!Number.isInteger(taskId) || taskId <= 0) throw new AppError('Invalid task id', 400);
    const body = submitSchema.parse(req.body);

    const tasks = await query<TaskRow>('SELECT * FROM tasks WHERE id = $1', [taskId]);
    const task = tasks.rows[0];
    if (!task) throw new AppError('Task not found', 404);

    const levels = await buildCurriculumView(req.user!);
    const view = findLessonView(levels, task.lesson_id);
    if (!view) throw new AppError('Task not found', 404);
    if (!view.unlocked) throw new AppError('This lesson is still locked', 403);

    const feedback = await chatComplete(
      [systemMessage(TASK_GRADING_AGENT(task.ai_grading_criteria, body.answer))],
      { model: 'strong' },
    );

    const previous = await query<{ status: string }>(
      'SELECT status FROM user_task_progress WHERE user_id = $1 AND task_id = $2',
      [req.user!.id, taskId],
    );
    const firstCompletion = previous.rows[0]?.status !== 'completed';

    await query(
      `INSERT INTO user_task_progress (user_id, task_id, status, user_answer, ai_feedback, completed_at)
       VALUES ($1, $2, 'completed', $3, $4, NOW())
       ON CONFLICT (user_id, task_id)
       DO UPDATE SET status = 'completed',
                     user_answer = EXCLUDED.user_answer,
                     ai_feedback = EXCLUDED.ai_feedback,
                     completed_at = COALESCE(user_task_progress.completed_at, NOW())`,
      [req.user!.id, taskId, body.answer, feedback],
    );

    const xpAwarded = firstCompletion ? XP_PER_TASK : 0;
    const user = await touchActivity(req.user!.id, xpAwarded);

    return ok(res, {
      feedback,
      status: 'completed',
      xpAwarded,
      user: toPublicUser(user),
    });
  }),
);
