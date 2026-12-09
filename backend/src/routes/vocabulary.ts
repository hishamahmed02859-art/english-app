import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/db';
import { authenticate } from '../middleware/authenticate';
import { VocabularyRow } from '../types/models';
import { AppError, asyncHandler, ok } from '../utils/http';
import { calculateNextReview } from '../utils/spacedRepetition';

export const vocabularyRouter = Router();

vocabularyRouter.use(authenticate);

function toPublic(row: VocabularyRow) {
  return {
    id: row.id,
    word: row.word,
    translationAr: row.translation_ar,
    exampleSentence: row.example_sentence,
    nextReviewDate: row.next_review_date,
    intervalDays: row.interval_days,
    easeFactor: row.ease_factor,
    repetitions: row.repetitions,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

const createSchema = z
  .object({
    word: z.string().trim().min(1, 'Word is required').max(100),
    translationAr: z.string().trim().min(1).max(255).optional(),
    translation_ar: z.string().trim().min(1).max(255).optional(),
    exampleSentence: z.string().trim().max(1000).optional(),
    example_sentence: z.string().trim().max(1000).optional(),
  })
  .refine((body) => Boolean(body.translationAr ?? body.translation_ar), {
    message: 'The Arabic translation is required',
    path: ['translationAr'],
  });

vocabularyRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const rows = await query<VocabularyRow>(
      'SELECT * FROM vocabulary WHERE user_id = $1 ORDER BY created_at DESC',
      [req.user!.id],
    );
    return ok(res, rows.rows.map(toPublic));
  }),
);

vocabularyRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const body = createSchema.parse(req.body);
    const rows = await query<VocabularyRow>(
      `INSERT INTO vocabulary (user_id, word, translation_ar, example_sentence)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, lower(word)) DO UPDATE
         SET translation_ar = EXCLUDED.translation_ar,
             example_sentence = COALESCE(EXCLUDED.example_sentence, vocabulary.example_sentence)
       RETURNING *`,
      [
        req.user!.id,
        body.word,
        body.translationAr ?? body.translation_ar,
        body.exampleSentence ?? body.example_sentence ?? null,
      ],
    );
    return ok(res, toPublic(rows.rows[0]), 201);
  }),
);

vocabularyRouter.get(
  '/review',
  asyncHandler(async (req, res) => {
    const rows = await query<VocabularyRow>(
      `SELECT * FROM vocabulary
        WHERE user_id = $1 AND next_review_date <= CURRENT_DATE
        ORDER BY next_review_date ASC, id ASC`,
      [req.user!.id],
    );
    return ok(res, rows.rows.map(toPublic));
  }),
);

const reviewSchema = z.object({ quality: z.number().int().min(0).max(5) });

vocabularyRouter.post(
  '/:id/review',
  asyncHandler(async (req, res) => {
    const wordId = Number(req.params.id);
    if (!Number.isInteger(wordId) || wordId <= 0) throw new AppError('Invalid word id', 400);
    const body = reviewSchema.parse(req.body);

    const existing = await query<VocabularyRow>(
      'SELECT * FROM vocabulary WHERE id = $1 AND user_id = $2',
      [wordId, req.user!.id],
    );
    const row = existing.rows[0];
    if (!row) throw new AppError('Word not found', 404);

    const next = calculateNextReview(body.quality, row.interval_days, row.ease_factor, row.repetitions);
    const updated = await query<VocabularyRow>(
      `UPDATE vocabulary
          SET interval_days = $3,
              ease_factor = $4,
              repetitions = $5,
              next_review_date = $6
        WHERE id = $1 AND user_id = $2
        RETURNING *`,
      [
        wordId,
        req.user!.id,
        next.interval,
        next.ease,
        next.reps,
        next.nextDate.toISOString().slice(0, 10),
      ],
    );

    return ok(res, toPublic(updated.rows[0]));
  }),
);
