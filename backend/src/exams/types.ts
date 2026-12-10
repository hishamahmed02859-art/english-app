import type { CefrLevel } from '../types/models';
import type { ExamItemKind, ExamKind } from './config';

export interface McqItem {
  id: string;
  kind: 'mcq';
  level: CefrLevel;
  prompt: string;
  options: string[];
  correctIndex: number;
  skill: 'grammar' | 'vocabulary' | 'reading';
}

export interface SpokenItem {
  id: string;
  kind: 'spoken';
  level: CefrLevel;
  /** The question the learner answers out loud. */
  prompt: string;
  /** One short Arabic line telling the learner what is expected. */
  hintAr: string;
  /** Ideas a good answer contains; the judge uses them, learners never see them. */
  keyPoints: string[];
}

export interface ListenWriteItem {
  id: string;
  kind: 'listen_write';
  level: CefrLevel;
  /** The sentence the app speaks; the learner writes what they heard. */
  audioText: string;
  /** Accepted wording, used by the offline fallback comparison. */
  answerText: string;
  hintAr: string;
}

export type ExamItem = McqItem | SpokenItem | ListenWriteItem;

/** What the learner sends back for one item. */
export interface ExamAnswer {
  itemId: string;
  /** Chosen option index for mcq; the written text for the other two. */
  answer: number | string | null;
  skipped: boolean;
}

export interface GradedItem {
  itemId: string;
  kind: ExamItemKind;
  level: CefrLevel;
  correct: boolean;
  skipped: boolean;
  why: string;
  modelAnswer: string;
  givenAnswer: string;
  /** False when the judge could not run, so the result says so instead of pretending. */
  graded: boolean;
}

export interface ExamResult {
  kind: ExamKind;
  level: CefrLevel | null;
  correctCount: number;
  total: number;
  scorePercent: number;
  items: GradedItem[];
}
