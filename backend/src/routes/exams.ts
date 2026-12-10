import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/db';
import { CEFR_ORDER, CefrLevel, UserRow } from '../types/models';
import { authenticate } from '../middleware/authenticate';
import { AppError, asyncHandler, ok } from '../utils/http';
import {
  EXAM_FLAGS,
  FINAL_BLUEPRINT,
  PLACEMENT_BLUEPRINT,
  levelExamBlueprint,
  type ExamBlueprint,
} from '../exams/config';
import { buildExamItems } from '../exams/generate';
import { gradeExam } from '../exams/grading';
import type { ExamAnswer, ExamItem } from '../exams/types';

export const examsRouter = Router();

const LEVEL_CODES: CefrLevel[] = CEFR_ORDER.filter((level) => level !== 'C2');

function blueprintFor(
  kind: string,
  levelCode?: string,
): { blueprint: ExamBlueprint; level: CefrLevel | null } {
  if (kind === 'placement') return { blueprint: PLACEMENT_BLUEPRINT, level: null };
  if (kind === 'final') return { blueprint: FINAL_BLUEPRINT, level: null };
  if (kind === 'level') {
    const level = LEVEL_CODES.find((code) => code === levelCode);
    if (!level) throw new AppError('Unknown level for a level exam', 400);
    return { blueprint: levelExamBlueprint(level), level };
  }
  throw new AppError('Unknown exam kind', 400);
}

/** What the learner may see. Correct answers, expected wording and key points stay on the server. */
function toClientItem(item: ExamItem) {
  if (item.kind === 'mcq') {
    return { id: item.id, kind: item.kind, level: item.level, prompt: item.prompt, options: item.options };
  }
  if (item.kind === 'spoken') {
    return { id: item.id, kind: item.kind, level: item.level, prompt: item.prompt, hintAr: item.hintAr };
  }
  // The sentence is spoken by the app, so the client needs the text to speak it.
  // It is never rendered on screen before the answer is submitted.
  return {
    id: item.id,
    kind: item.kind,
    level: item.level,
    audioText: item.audioText,
    hintAr: item.hintAr,
  };
}

async function serveItems(kind: string, levelCode: string | undefined, fresh: boolean) {
  const { blueprint, level } = blueprintFor(kind, levelCode);
  const { items, source } = await buildExamItems(blueprint, { fresh });
  return { blueprint, level, items, source };
}

examsRouter.get(
  '/placement/items',
  authenticate,
  asyncHandler(async (_req, res) => {
    const { items, source, level } = await serveItems('placement', undefined, false);
    return ok(res, { kind: 'placement', level, source, items: items.map(toClientItem) });
  }),
);

examsRouter.get(
  '/final/items',
  authenticate,
  asyncHandler(async (_req, res) => {
    const { items, source, level } = await serveItems('final', undefined, false);
    return ok(res, { kind: 'final', level, source, items: items.map(toClientItem) });
  }),
);

examsRouter.get(
  '/level/:code/items',
  authenticate,
  asyncHandler(async (req, res) => {
    const { items, source, level } = await serveItems('level', req.params.code, false);
    return ok(res, { kind: 'level', level, source, items: items.map(toClientItem) });
  }),
);

const submitSchema = z.object({
  kind: z.enum(['placement', 'level', 'final']),
  level: z.enum(['A1', 'A2', 'B1', 'B2', 'C1']).optional(),
  retake: z.boolean().optional().default(false),
  answers: z
    .array(
      z.object({
        itemId: z.string().min(1),
        answer: z.union([z.number(), z.string(), z.null()]),
        skipped: z.boolean().optional().default(false),
      }),
    )
    .min(1),
});

examsRouter.post(
  '/submit',
  authenticate,
  asyncHandler(async (req, res) => {
    const body = submitSchema.parse(req.body);
    const { blueprint, level } = blueprintFor(body.kind, body.level);
    const { items, source } = await buildExamItems(blueprint, {
      fresh: EXAM_FLAGS.freshItemsOnRetake && body.retake,
    });

    const known = new Set(items.map((item) => item.id));
    const answers: ExamAnswer[] = body.answers
      .filter((answer) => known.has(answer.itemId))
      .map((answer) => ({ itemId: answer.itemId, answer: answer.answer, skipped: answer.skipped }));

    if (answers.length === 0) {
      throw new AppError('None of the submitted answers matched this exam', 400);
    }

    const result = await gradeExam(items, answers, body.kind, level);
    const user: UserRow = req.user!;

    await query(
      `INSERT INTO exam_results (user_id, kind, level, correct_count, total, score_percent, source, details)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        user.id,
        result.kind,
        result.level,
        result.correctCount,
        result.total,
        result.scorePercent,
        source,
        JSON.stringify(result.items),
      ],
    );

    if (body.kind === 'placement') {
      await query('UPDATE users SET current_level = $2, placement_done = TRUE WHERE id = $1', [
        user.id,
        levelFromScore(result.scorePercent),
      ]);
    }

    return ok(res, { ...result, source, flags: EXAM_FLAGS });
  }),
);

examsRouter.get(
  '/mine',
  authenticate,
  asyncHandler(async (req, res) => {
    const user: UserRow = req.user!;
    const rows = await query<{
      id: number;
      kind: string;
      level: string | null;
      correct_count: number;
      total: number;
      score_percent: number;
      created_at: string;
    }>(
      `SELECT id, kind, level, correct_count, total, score_percent, created_at
         FROM exam_results WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50`,
      [user.id],
    );
    return ok(res, {
      results: rows.rows.map((row) => ({
        id: row.id,
        kind: row.kind,
        level: row.level,
        correctCount: row.correct_count,
        total: row.total,
        scorePercent: row.score_percent,
        createdAt: row.created_at,
      })),
    });
  }),
);

/** Placement only: a band for the whole programme, never a claim about a level exam. */
function levelFromScore(scorePercent: number): CefrLevel {
  if (scorePercent >= 90) return 'C1';
  if (scorePercent >= 75) return 'B2';
  if (scorePercent >= 60) return 'B1';
  if (scorePercent >= 40) return 'A2';
  return 'A1';
}
