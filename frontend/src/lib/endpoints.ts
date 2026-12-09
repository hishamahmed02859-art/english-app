import { getData, patchData, postData } from './api';
import type {
  ChatMessage,
  DailyTask,
  LessonDetail,
  LessonSummary,
  LevelSummary,
  PlacementQuestion,
  PlacementResult,
  PracticeKind,
  PracticeSet,
  RoleplayFeedback,
  RoleplayField,
  RoleplaySessionInfo,
  TutorReply,
  User,
  VocabularyWord,
} from './types';

export interface AuthResponse {
  token: string;
  user: User;
}

export const authApi = {
  register: (body: { name: string; email: string; password: string }) =>
    postData<AuthResponse>('/auth/register', body),
  login: (body: { email: string; password: string }) => postData<AuthResponse>('/auth/login', body),
  me: () => getData<{ user: User }>('/auth/me'),
  update: (body: { uiLanguage?: 'ar' | 'en'; name?: string }) =>
    patchData<{ user: User }>('/auth/me', body),
};

export const placementApi = {
  questions: () => getData<{ questions: PlacementQuestion[]; source: 'ai' | 'fallback' }>('/placement/questions'),
  submit: (answers: Array<{ questionId: string; answer: number }>) =>
    postData<PlacementResult>('/placement/submit', { answers }),
};

export const levelsApi = {
  all: () => getData<LevelSummary[]>('/levels'),
  lessons: (code: string) =>
    getData<{ level: LevelSummary; lessons: LessonSummary[] }>(`/levels/${code}/lessons`),
};

export const lessonsApi = {
  detail: (id: number) => getData<LessonDetail>(`/lessons/${id}`),
  complete: (id: number) =>
    postData<{ lessonId: number; xpAwarded: number; nextLessonId: number | null; user: User }>(
      `/lessons/${id}/complete`,
    ),
};

export const tasksApi = {
  submit: (taskId: number, answer: string) =>
    postData<{ feedback: string; status: string; xpAwarded: number; user: User }>(
      `/tasks/${taskId}/submit`,
      { answer },
    ),
};

export const tutorApi = {
  start: () =>
    postData<{ sessionId: string; message: { id: number; role: 'assistant'; content: TutorReply; createdAt: string } }>(
      '/ai/chat/start',
    ),
  send: (sessionId: string, message: string) =>
    postData<{ sessionId: string; reply: TutorReply; message: { id: number; content: TutorReply } }>('/ai/chat', {
      sessionId,
      message,
    }),
  history: (sessionId: string) => getData<ChatMessage[]>(`/ai/chat/${sessionId}/history`),
};

export const roleplayApi = {
  fields: () => getData<RoleplayField[]>('/roleplay/fields'),
  start: (body: { field: string; mode: 'work' | 'interview'; goal: string }) =>
    postData<{
      sessionId: string;
      field: string;
      mode: 'work' | 'interview';
      scenario: {
        ar: string;
        en: string;
        aiRoleAr: string;
        aiRoleEn: string;
        userRoleAr: string;
        userRoleEn: string;
      };
      opening: string;
    }>('/roleplay/start', body),
  send: (sessionId: string, message: string) =>
    postData<{
      reply: string;
      translationAr: string;
      correctionAr: string | null;
      correctionEn: string | null;
      suggestionAr: string;
    }>(`/roleplay/${sessionId}/message`, { message }),
  feedback: (sessionId: string) => postData<RoleplayFeedback>(`/roleplay/${sessionId}/feedback`),
  history: (sessionId: string) =>
    getData<{ session: RoleplaySessionInfo; messages: ChatMessage[]; feedback: RoleplayFeedback | null }>(
      `/roleplay/${sessionId}/history`,
    ),
  sessions: () => getData<Array<RoleplaySessionInfo & { createdAt: string }>>('/roleplay/sessions'),
};

export const practiceApi = {
  get: (kind: PracticeKind, lessonId: number) =>
    getData<PracticeSet>(`/practice/${kind}`, { lessonId }),
  submit: (kind: PracticeKind, body: { lessonId: number; score: number; total: number }) =>
    postData<{ xpAwarded: number; user: User }>(`/practice/${kind}/submit`, body),
};

export const vocabularyApi = {
  all: () => getData<VocabularyWord[]>('/vocabulary'),
  add: (body: { word: string; translationAr: string; exampleSentence?: string }) =>
    postData<VocabularyWord>('/vocabulary', body),
  reviewList: () => getData<VocabularyWord[]>('/vocabulary/review'),
  review: (id: number, quality: number) =>
    postData<VocabularyWord>(`/vocabulary/${id}/review`, { quality }),
};

export const dailyTasksApi = {
  today: () => getData<DailyTask[]>('/daily-tasks/today'),
  complete: (id: number) => postData<DailyTask>(`/daily-tasks/${id}/complete`),
};
