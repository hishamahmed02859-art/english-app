export type UiLanguage = 'ar' | 'en';
export type CefrLevel = 'A0' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
/** The programme ladder: A0 to C2. C2 sits at the top and is seeded like any other level. */
export const CEFR_ORDER: CefrLevel[] = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export interface UserRow {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  ui_language: UiLanguage;
  current_level: CefrLevel;
  placement_done: boolean;
  xp: number;
  streak_days: number;
  last_active: string | null;
  created_at: string;
  /** Set when the learner confirms a code sent to their address. */
  email_verified_at: string | null;
}

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  uiLanguage: UiLanguage;
  currentLevel: CefrLevel;
  placementDone: boolean;
  xp: number;
  streakDays: number;
  lastActive: string | null;
  emailVerified: boolean;
  createdAt: string;
  isAdmin: boolean;
  isGuest: boolean;
}

export interface LevelRow {
  id: number;
  code: CefrLevel;
  title_ar: string;
  title_en: string;
  description_ar: string | null;
  description_en: string | null;
  order: number;
}

export interface LessonRow {
  id: number;
  level_id: number;
  title_ar: string;
  title_en: string;
  content_ar: string;
  content_en: string;
  content_extra_ar?: string;
  content_extra_en?: string;
  video_id: string;
  video_start_sec: number;
  video_end_sec: number;
  order: number;
  is_locked: boolean;
  created_at: string;
}

export interface TaskRow {
  id: number;
  lesson_id: number;
  type: 'writing' | 'speaking' | 'reading' | 'listening' | 'quiz';
  prompt_ar: string;
  prompt_en: string;
  correct_answer: string | null;
  ai_grading_criteria: string;
}

export interface VocabularyRow {
  id: number;
  user_id: string;
  word: string;
  translation_ar: string;
  example_sentence: string | null;
  next_review_date: string;
  interval_days: number;
  ease_factor: number;
  repetitions: number;
  created_at: string;
}
