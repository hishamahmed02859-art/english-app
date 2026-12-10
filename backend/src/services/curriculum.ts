import { query } from '../config/db';
import { CEFR_ORDER, CefrLevel, LessonRow, LevelRow, UserRow } from '../types/models';

export type LessonStatus = 'not_started' | 'in_progress' | 'completed';

export interface LessonView {
  lesson: LessonRow;
  level: LevelRow;
  unlocked: boolean;
  status: LessonStatus;
  score: number;
}

export interface LevelView {
  level: LevelRow;
  unlocked: boolean;
  lessons: LessonView[];
  completedLessons: number;
  totalLessons: number;
}

export function levelOrder(code: CefrLevel): number {
  const index = CEFR_ORDER.indexOf(code);
  // A code outside the ladder (C2, which the programme no longer has) sorts last.
  return index === -1 ? 99 : index + 1;
}

/**
 * Locks are computed, not stored: a level opens when it is the user's level or
 * below, or when the level before it is finished. Inside a level the lessons are
 * sequential, except in levels the user has already moved past.
 */
export async function buildCurriculumView(user: UserRow): Promise<LevelView[]> {
  const [levelsResult, lessonsResult, progressResult] = await Promise.all([
    query<LevelRow>('SELECT * FROM levels WHERE code <> \'C2\' ORDER BY "order" ASC'),
    query<LessonRow>('SELECT * FROM lessons ORDER BY level_id ASC, "order" ASC'),
    query<{ lesson_id: number; status: LessonStatus; score: number }>(
      'SELECT lesson_id, status, score FROM user_lesson_progress WHERE user_id = $1',
      [user.id],
    ),
  ]);

  const progressByLesson = new Map(
    progressResult.rows.map((row) => [row.lesson_id, row] as const),
  );
  const currentOrder = levelOrder(user.current_level);
  const views: LevelView[] = [];
  let previousLevelFinished = false;

  for (const level of levelsResult.rows) {
    const levelLessons = lessonsResult.rows.filter((lesson) => lesson.level_id === level.id);
    const levelUnlocked = level.order <= currentOrder || previousLevelFinished;
    let previousLessonCompleted = false;
    const lessonViews: LessonView[] = [];

    for (let index = 0; index < levelLessons.length; index += 1) {
      const lesson = levelLessons[index];
      const progress = progressByLesson.get(lesson.id);
      const status: LessonStatus = progress?.status ?? 'not_started';
      const unlocked =
        levelUnlocked &&
        (level.order < currentOrder ||
          index === 0 ||
          previousLessonCompleted ||
          status === 'completed');

      lessonViews.push({
        lesson,
        level,
        unlocked,
        status,
        score: progress?.score ?? 0,
      });
      previousLessonCompleted = status === 'completed';
    }

    const completedLessons = lessonViews.filter((view) => view.status === 'completed').length;
    views.push({
      level,
      unlocked: levelUnlocked,
      lessons: lessonViews,
      completedLessons,
      totalLessons: lessonViews.length,
    });
    previousLevelFinished = lessonViews.length > 0 && completedLessons === lessonViews.length;
  }

  return views;
}

export function findLessonView(views: LevelView[], lessonId: number): LessonView | undefined {
  for (const levelView of views) {
    const match = levelView.lessons.find((view) => view.lesson.id === lessonId);
    if (match) return match;
  }
  return undefined;
}
