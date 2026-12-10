import type { CefrLevel } from '../../types/models';

export type TaskType = 'writing' | 'speaking' | 'reading' | 'listening' | 'quiz';

export interface SeedTask {
  type: TaskType;
  promptAr: string;
  promptEn: string;
  correctAnswer: string | null;
  criteria: string;
}

export interface SeedLesson {
  titleAr: string;
  titleEn: string;
  contentAr: string;
  contentEn: string;
  task: SeedTask;
  /** Extra tasks the lesson also sets, so a lesson can carry more than one skill. */
  extraTasks?: SeedTask[];
}

export interface SeedLevel {
  code: CefrLevel;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  lessons: SeedLesson[];
}
