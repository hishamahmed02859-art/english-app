import type { CefrLevel } from '../types/models';

/**
 * One exam engine, three blueprints. A placement test, a level exam and the
 * final exam differ only in which levels their items are drawn from and how
 * many of each kind they ask for. Grading, skipping and reporting are shared.
 */
export type ExamKind = 'placement' | 'level' | 'final';

export type ExamItemKind = 'mcq' | 'spoken' | 'listen_write';

export interface ExamBlueprint {
  kind: ExamKind;
  /** How many items of each kind the exam asks for. */
  counts: Record<ExamItemKind, number>;
  /** Levels the item pool is drawn from, and the weight of each. */
  levels: Array<{ level: CefrLevel; weight: number }>;
}

/**
 * Product flags. Both are defaults pending the owner's decision; they are read
 * from here so a change is one line, never a rebuild of the exam flow.
 */
export const EXAM_FLAGS = {
  /**
   * DEFAULT, PENDING THE OWNER'S CALL: a failed level exam is shown clearly but
   * the next level stays open. Set to true to lock the next level until the
   * learner passes the exam.
   */
  gateNextLevelOnExam: false,
  /**
   * DEFAULT, PENDING THE OWNER'S CALL: retakes are unlimited and each attempt
   * draws fresh items. Set to false to serve the same items again.
   */
  retakesUnlimited: true,
  /** A retake always builds a new item set unless retakesUnlimited is false. */
  freshItemsOnRetake: true,
} as const;

export const PLACEMENT_BLUEPRINT: ExamBlueprint = {
  kind: 'placement',
  counts: { mcq: 10, spoken: 5, listen_write: 5 },
  levels: [
    { level: 'A0', weight: 1 },
    { level: 'A1', weight: 1 },
    { level: 'A2', weight: 1 },
    { level: 'B1', weight: 1 },
    { level: 'B2', weight: 1 },
    { level: 'C1', weight: 1 },
  ],
};

export function levelExamBlueprint(level: CefrLevel): ExamBlueprint {
  return {
    kind: 'level',
    counts: { mcq: 10, spoken: 5, listen_write: 5 },
    levels: [{ level, weight: 1 }],
  };
}

export const FINAL_BLUEPRINT: ExamBlueprint = {
  kind: 'final',
  counts: { mcq: 15, spoken: 5, listen_write: 5 },
  levels: [
    { level: 'A0', weight: 1 },
    { level: 'A1', weight: 1 },
    { level: 'A2', weight: 1 },
    { level: 'B1', weight: 1 },
    { level: 'B2', weight: 1 },
    { level: 'C1', weight: 1 },
  ],
};
