import { deleteData, getData, patchData, postData } from './api';
import type {
  AdminFeedbackItem,
  AdminLessonResult,
  AdminVideo,
  ChatMessage,
  DailyTask,
  FeedbackItem,
  FeedbackKind,
  LessonDetail,
  LessonSummary,
  LevelSummary,
  PlacementQuestion,
  PlacementResult,
  ProfileOverview,
  PracticeKind,
  PracticeSet,
  RoleplayFeedback,
  RoleplayField,
  RoleplaySessionInfo,
  TutorReply,
  User,
  VocabularyWord, VideoChapters, ExamItemsResponse, ExamResponse} from './types';

export interface AuthResponse {
  token: string;
  user: User;
}

export const authApi = {
  register: (body: { name: string; email: string; password: string }) =>
    postData<AuthResponse>('/auth/register', body),
  login: (body: { email: string; password: string }) => postData<AuthResponse>('/auth/login', body),
  guest: () => postData<AuthResponse>('/auth/guest', {}),
  upgrade: (body: { name: string; email: string; password: string }) =>
    postData<AuthResponse>('/auth/upgrade', body),
  me: () => getData<{ user: User }>('/auth/me'),
  update: (body: { uiLanguage?: 'ar' | 'en'; name?: string }) =>
    patchData<{ user: User }>('/auth/me', body),
  requestVerify: () =>
    postData<{ sent?: boolean; alreadyVerified?: boolean; deliveryConfigured: boolean; message?: string }>(
      '/auth/email/verify/request',
      {},
    ),
  confirmVerify: (code: string) => postData<{ user: User }>('/auth/email/verify/confirm', { code }),
  forgotPassword: (email: string) =>
    postData<{ sent: boolean; deliveryConfigured: boolean; message?: string }>('/auth/password/forgot', { email }),
  resetPassword: (body: { email: string; code: string; password: string }) =>
    postData<{ reset: boolean }>('/auth/password/reset', body),
};

export const profileApi = {
  overview: () => getData<ProfileOverview>('/profile/overview'),
};

export const placementApi = {
  questions: () => getData<{ questions: PlacementQuestion[]; source: 'bank'; version: number }>('/placement/questions'),
  submit: (answers: Array<{ questionId: string; answer: number | string }>) =>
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
  explain: (body: {
    kind: string;
    sentence?: string;
    options?: string[];
    correctAnswer: string;
    givenAnswer: string;
    word?: string;
    arabic?: string;
  }) => postData<{ explanationAr: string; explanationEn: string }>('/practice/explain', body),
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

export const feedbackApi = {
  send: (body: { kind: FeedbackKind; message: string; page?: string }) =>
    postData<FeedbackItem>('/feedback', body),
  sendPublic: (body: { kind: FeedbackKind; message: string; name?: string; email?: string; page?: string }) =>
    postData<{ received: boolean }>('/feedback/public', body),
  mine: () => getData<FeedbackItem[]>('/feedback/mine'),
  remove: (id: number) => deleteData<{ deleted: boolean }>(`/feedback/${id}`),
};

export const adminApi = {
  status: () => getData<{ admin: boolean; aiConfigured: boolean; videos: number }>('/admin/status'),
  videos: () => getData<AdminVideo[]>('/admin/videos'),
  addVideo: (body: { url: string; title?: string; levelCode?: string; notes?: string }) =>
    postData<AdminVideo>('/admin/videos', body),
  removeVideo: (id: number) => deleteData<{ deleted: boolean }>(`/admin/videos/${id}`),
  createLesson: (body: {
    levelCode: string;
    titleAr?: string;
    titleEn?: string;
    videoId?: string;
    startSec?: number;
    endSec?: number;
    generate?: boolean;
    contentAr?: string;
    contentEn?: string;
    taskPromptAr?: string;
    taskPromptEn?: string;
    taskType?: 'writing' | 'speaking' | 'quiz';
  }) => postData<AdminLessonResult>('/admin/lessons', body),
  removeLesson: (id: number) => deleteData<{ deleted: boolean }>(`/admin/lessons/${id}`),
  feedback: () =>
    getData<{ items: AdminFeedbackItem[]; counts: Array<{ status: string; count: number }> }>('/admin/feedback'),
  setFeedbackStatus: (id: number, status: 'new' | 'read' | 'closed') =>
    patchData<AdminFeedbackItem>(`/admin/feedback/${id}`, { status }),
};

export const videoApi = {
  chapters: () => getData<VideoChapters>('/video/chapters'),
};

export const examsApi = {
  placementItems: () => getData<ExamItemsResponse>('/exams/placement/items'),
  finalItems: () => getData<ExamItemsResponse>('/exams/final/items'),
  levelItems: (code: string) => getData<ExamItemsResponse>(`/exams/level/${code}/items`),
  submit: (body: {
    sessionId: string;
    answers: Array<{ itemId: string; answer: number | string | null; skipped: boolean }>;
  }) => postData<ExamResponse>('/exams/submit', body),
};
