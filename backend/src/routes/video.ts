import { Router } from 'express';
import {
  COURSE_VIDEO_ID,
  VIDEO_CLOSING_SECONDS,
  VIDEO_LEVEL_CHAPTERS,
  VIDEO_TOTAL_SECONDS,
  formatTimestamp,
} from '../data/videoChapters';
import { asyncHandler, ok } from '../utils/http';

export const videoRouter = Router();

/**
 * Public: the level chapters of the course video, exactly as the video's own
 * description lists them. `source: 'description'` marks them as supplied by the
 * source rather than estimated.
 */
videoRouter.get(
  '/chapters',
  asyncHandler(async (_req, res) =>
    ok(res, {
      videoId: COURSE_VIDEO_ID,
      totalSeconds: VIDEO_TOTAL_SECONDS,
      closingSeconds: VIDEO_CLOSING_SECONDS,
      source: 'description',
      chapters: VIDEO_LEVEL_CHAPTERS.map((chapter) => ({
        ...chapter,
        startLabel: formatTimestamp(chapter.startSeconds),
        endLabel: formatTimestamp(chapter.endSeconds),
      })),
    }),
  ),
);
