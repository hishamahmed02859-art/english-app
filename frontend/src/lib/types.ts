export type CefrLevel = 'A0' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export interface User {
  id: string;
  email: string;
  name: string;
  uiLanguage: 'ar' | 'en';
  currentLevel: CefrLevel;
  placementDone: boolean;
  xp: number;
  streakDays: number;
  lastActive: string | null;
  createdAt: string;
  emailVerified?: boolean;
  isAdmin?: boolean;
  isGuest?: boolean;
}

export interface LevelSummary {
  code: CefrLevel;
  titleAr: string;
  titleEn: string;
  descriptionAr: string | null;
  descriptionEn: string | null;
  order: number;
  locked: boolean;
  completedLessons: number;
  totalLessons: number;
}

export interface LessonSummary {
  id: number;
  titleAr: string;
  titleEn: string;
  order: number;
  locked: boolean;
  status: 'not_started' | 'in_progress' | 'completed';
  score: number;
  videoStartSec: number;
  videoEndSec: number;
  segmentSource: 'lesson' | 'level-split' | 'none';
}

export interface TaskDetail {
  id: number;
  type: 'writing' | 'speaking' | 'quiz';
  promptAr: string;
  promptEn: string;
  progress: { status: string; userAnswer: string | null; aiFeedback: string | null } | null;
}

export interface LessonDetail {
  lesson: {
    id: number;
    levelCode: CefrLevel;
    titleAr: string;
    titleEn: string;
    contentAr: string;
    contentEn: string;
    contentExtraAr?: string;
    contentExtraEn?: string;
    order: number;
    status: string;
    score: number;
  };
  video: {
    videoId: string;
    startSec: number;
    endSec: number;
    startLabel: string;
    endLabel: string;
    isFullVideo: boolean;
    suggestedStartMinute: number;
    youtubeUrl: string;
  };
  task: TaskDetail | null;
  tasks?: TaskDetail[];
}

export interface DailyTask {
  id: number;
  descriptionAr: string;
  descriptionEn: string;
  dueDate: string;
  status: 'pending' | 'completed';
  relatedLessonId: number | null;
}

export type PlacementKind = 'choice' | 'listening' | 'speaking';

export interface PlacementQuestion {
  id: string;
  level: CefrLevel;
  kind: PlacementKind;
  question: string;
  options: string[];
  skill: 'grammar' | 'vocabulary' | 'reading' | 'listening' | 'speaking';
  /** Listening only: the sentence the device reads out loud. */
  speakText?: string;
}

export interface PlacementReviewItem {
  questionId: string;
  question: string;
  kind?: PlacementKind;
  options: string[];
  correctIndex: number;
  correctAnswer: string;
  givenAnswer: string;
  correct: boolean;
  skill: string;
  level: string;
}

export interface PlacementResult {
  level: CefrLevel;
  strengths: string[];
  weaknesses: string[];
  correctCount: number;
  total: number;
  source: 'bank';
  perKind?: Partial<Record<PlacementKind, { correct: number; total: number }>>;
  speakingGradedBy?: 'ai' | 'keywords';
  review?: PlacementReviewItem[];
}

export interface TutorReply {
  en: string;
  ar: string;
  questionEn: string;
  correctionEn: string | null;
  correctionAr: string | null;
  text: string;
}

export interface ChatMessage {
  id: number | string;
  role: 'user' | 'assistant';
  content: string;
  createdAt?: string;
}

export interface VocabularyWord {
  id: number;
  word: string;
  translationAr: string;
  exampleSentence: string | null;
  nextReviewDate: string;
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
}

export interface RoleplayField {
  id: string;
  labelAr: string;
  labelEn: string;
  hint: string;
}

export interface RoleplaySessionInfo {
  sessionId: string;
  field: string;
  mode: 'work' | 'interview';
  scenarioAr: string;
  scenarioEn: string;
  aiRoleAr: string;
  aiRoleEn: string;
  userRoleAr: string;
  userRoleEn: string;
}

export interface RoleplayFeedback {
  overall_ar: string;
  score_label: string;
  strengths_ar: string[];
  improvements_ar: string[];
  corrections: Array<{ original: string; corrected: string; note_ar: string }>;
  next_steps_ar: string[];
}

export type PracticeKind = 'sentence' | 'gapfill' | 'audio' | 'visual';

export interface PracticeExercise {
  id: string;
  sentence?: string;
  words?: string[];
  options?: string[];
  correctIndex?: number;
  word?: string;
  arabic?: string;
  emoji?: string;
  translationAr?: string | null;
}

export interface PracticeSet {
  kind: PracticeKind;
  source: 'ai' | 'fallback';
  exercises: PracticeExercise[];
}

export interface AdminVideo {
  id: number;
  youtubeId: string;
  url: string;
  title: string | null;
  notes: string | null;
  levelCode: CefrLevel | null;
  createdAt: string;
}

export interface AdminLessonResult {
  lessonId: number;
  order: number;
  levelCode: CefrLevel;
  titleAr: string;
  titleEn: string;
  generated: boolean;
}

export interface ProfileLesson {
  id: number;
  titleAr: string;
  titleEn: string;
  order: number;
  locked: boolean;
  completed: boolean;
}

export interface ProfilePractice {
  kind: PracticeKind;
  attempts: number;
  lastScore: number;
  lastTotal: number;
  bestPercent: number;
  lastAt: string | null;
}

export interface ProfileActivityDay {
  day: string;
  lessons: number;
  practice: number;
  tasks: number;
}

export interface ProfileOverview {
  user: User;
  level: { code: CefrLevel; titleAr: string; titleEn: string; totalLessons: number; completedLessons: number } | null;
  lessons: ProfileLesson[];
  nextLesson: { id: number; titleAr: string; titleEn: string; order: number } | null;
  totals: {
    lessons_completed: number;
    lessons_total: number;
    tasks_completed: number;
    tasks_total: number;
    xp: number;
    streakDays: number;
    lastActive: string | null;
  };
  practice: ProfilePractice[];
  placement: { level: CefrLevel; takenAt: string; score: { correct: number; total: number } | null } | null;
  vocabulary: { words: number; due: number };
  roleplay: { sessions: number; last_at: string | null };
  dailyTasks: { done: number; total: number };
  activity: ProfileActivityDay[];
}

export type FeedbackKind = 'bug' | 'idea' | 'other';

export interface FeedbackItem {
  id: number;
  kind: FeedbackKind;
  message: string;
  page: string | null;
  status: 'new' | 'read' | 'closed';
  createdAt: string;
}

export interface AdminFeedbackItem extends FeedbackItem {
  userName: string;
  userEmail: string;
}

export interface VideoChapter {
  code: string;
  titleAr: string;
  startSeconds: number;
  endSeconds: number;
  startLabel: string;
  endLabel: string;
}

export interface VideoChapters {
  videoId: string;
  totalSeconds: number;
  closingSeconds: number;
  source: 'description';
  chapters: VideoChapter[];
}

export type ExamClientItem =
  | { id: string; kind: 'mcq'; level: string; prompt: string; options: string[] }
  | { id: string; kind: 'spoken'; level: string; prompt: string; hintAr: string }
  | { id: string; kind: 'listen_write'; level: string; audioText: string; hintAr: string };

export interface ExamItemsResponse {
  sessionId: string;
  kind: 'placement' | 'level' | 'final';
  level: string | null;
  source: 'ai' | 'fallback';
  items: ExamClientItem[];
}

export interface ExamGradedItem {
  itemId: string;
  kind: 'mcq' | 'spoken' | 'listen_write';
  level: string;
  correct: boolean;
  skipped: boolean;
  graded: boolean;
  why: string;
  modelAnswer: string;
  givenAnswer: string;
}

export interface ExamResponse {
  kind: 'placement' | 'level' | 'final';
  level: string | null;
  correctCount: number;
  total: number;
  scorePercent: number;
  items: ExamGradedItem[];
  source: 'ai' | 'fallback';
  flags: { gateNextLevelOnExam: boolean; retakesUnlimited: boolean; freshItemsOnRetake: boolean };
}
