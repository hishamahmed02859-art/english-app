import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import { lessonSegment } from '../data/videoChapters';
import { buildCurriculumView } from '../services/curriculum';
import { AppError, asyncHandler, ok } from '../utils/http';

export const levelsRouter = Router();

levelsRouter.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const views = await buildCurriculumView(req.user!);
    return ok(
      res,
      views.map((view) => ({
        code: view.level.code,
        titleAr: view.level.title_ar,
        titleEn: view.level.title_en,
        descriptionAr: view.level.description_ar,
        descriptionEn: view.level.description_en,
        order: view.level.order,
        locked: !view.unlocked,
        completedLessons: view.completedLessons,
        totalLessons: view.totalLessons,
      })),
    );
  }),
);

levelsRouter.get(
  '/:code/lessons',
  authenticate,
  asyncHandler(async (req, res) => {
    const code = req.params.code.toUpperCase();
    const views = await buildCurriculumView(req.user!);
    const view = views.find((entry) => entry.level.code === code);
    if (!view) throw new AppError(`Level ${code} was not found`, 404);

    return ok(res, {
      level: {
        code: view.level.code,
        titleAr: view.level.title_ar,
        titleEn: view.level.title_en,
        descriptionAr: view.level.description_ar,
        descriptionEn: view.level.description_en,
        order: view.level.order,
        locked: !view.unlocked,
        completedLessons: view.completedLessons,
        totalLessons: view.totalLessons,
      },
      lessons: view.lessons.map((entry) => {
        const stored =
          entry.lesson.video_start_sec > 0 && entry.lesson.video_end_sec > entry.lesson.video_start_sec
            ? { startSeconds: entry.lesson.video_start_sec, endSeconds: entry.lesson.video_end_sec }
            : null;
        const segment = stored ?? lessonSegment(code, entry.lesson.order, view.lessons.length);
        return {
          id: entry.lesson.id,
          titleAr: entry.lesson.title_ar,
          titleEn: entry.lesson.title_en,
          order: entry.lesson.order,
          locked: !entry.unlocked,
          status: entry.status,
          score: entry.score,
          videoStartSec: segment?.startSeconds ?? 0,
          videoEndSec: segment?.endSeconds ?? 0,
          segmentSource: stored ? 'lesson' : segment ? 'level-split' : 'none',
        };
      }),
    });
  }),
);
