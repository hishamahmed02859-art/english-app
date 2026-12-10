/**
 * The course video is one long YouTube video. Its own description carries the
 * level breakdown, and these numbers are copied from that description exactly
 * (checked against the video page). Nothing here is estimated.
 *
 * The video has no C2 chapter: it runs A0 to C1 and then the closing. C2 has to
 * come from the app's own lessons, not from the video.
 */
export const COURSE_VIDEO_ID = 'nSrjNHK6slw';

export interface VideoChapter {
  code: 'A0' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1';
  titleAr: string;
  /** Seconds from the start of the video, straight from the description. */
  startSeconds: number;
  /** Seconds where the next chapter begins; the last level ends where the closing starts. */
  endSeconds: number;
}

export const VIDEO_INTRO_SECONDS = 0;
export const VIDEO_CLOSING_SECONDS = 362405; // 100:40:05 الختام
export const VIDEO_TOTAL_SECONDS = 362536; // 100:42:16

export const VIDEO_LEVEL_CHAPTERS: VideoChapter[] = [
  { code: 'A0', titleAr: 'مستوى الابجديات', startSeconds: 300, endSeconds: 68536 }, // 5:00 → 19:02:16
  { code: 'A1', titleAr: 'مستوى التأسيس', startSeconds: 68536, endSeconds: 133020 }, // 19:02:16 → 36:57:00
  { code: 'A2', titleAr: 'مستوى التواصل', startSeconds: 133020, endSeconds: 191597 }, // 36:57:00 → 53:13:17
  { code: 'B1', titleAr: 'مستوى الطلاقة', startSeconds: 191597, endSeconds: 252806 }, // 53:13:17 → 70:13:26
  { code: 'B2', titleAr: 'مستوى الثقة', startSeconds: 252806, endSeconds: 309826 }, // 70:13:26 → 86:03:46
  { code: 'C1', titleAr: 'مستوى الاحتراف', startSeconds: 309826, endSeconds: 362405 }, // 86:03:46 → 100:40:05
];

export function chapterForLevel(level: string): VideoChapter | null {
  return VIDEO_LEVEL_CHAPTERS.find((chapter) => chapter.code === level) ?? null;
}

/**
 * The video's own description only marks level boundaries, never lesson ones, and
 * the transcript is disabled, so a lesson segment is the level's span split evenly
 * across its lessons. It is contiguous and covers the level, and the UI labels it
 * as a computed split rather than the video's own chaptering.
 */
export function lessonSegment(
  level: string,
  order: number,
  lessonCount: number,
): { startSeconds: number; endSeconds: number } | null {
  const chapter = chapterForLevel(level);
  if (!chapter || lessonCount <= 0 || order <= 0) return null;
  const span = chapter.endSeconds - chapter.startSeconds;
  const size = span / lessonCount;
  return {
    startSeconds: Math.round(chapter.startSeconds + (order - 1) * size),
    endSeconds: Math.round(chapter.startSeconds + order * size),
  };
}

export function formatTimestamp(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.floor(totalSeconds % 60);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${hours}:${pad(minutes)}:${pad(seconds)}`;
}
