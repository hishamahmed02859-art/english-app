import { PLACEMENT_BANK } from '../data/placementBank';
import type { CefrLevel } from '../types/models';
import type { ListenWriteItem, McqItem, SpokenItem } from './types';

/**
 * Offline items per level, used when the free AI tier is spent or the key is
 * missing, so an exam never fails to open. Same shapes as the generated items,
 * so grading cannot tell them apart.
 */
export const FALLBACK_A0_MCQ: McqItem[] = [
  {
    id: 'fa0-mcq-1',
    kind: 'mcq',
    level: 'A0',
    prompt: 'Which word starts with the sound /b/ ?',
    options: ['cat', 'ball', 'sun', 'moon'],
    correctIndex: 1,
    skill: 'vocabulary',
  },
  {
    id: 'fa0-mcq-2',
    kind: 'mcq',
    level: 'A0',
    prompt: 'Choose the correct greeting in the morning.',
    options: ['Good night', 'Good morning', 'Goodbye', 'See you'],
    correctIndex: 1,
    skill: 'vocabulary',
  },
  {
    id: 'fa0-mcq-3',
    kind: 'mcq',
    level: 'A0',
    prompt: 'Complete: I ___ a student.',
    options: ['is', 'am', 'are', 'be'],
    correctIndex: 1,
    skill: 'grammar',
  },
];

export const FALLBACK_A0_SPOKEN: SpokenItem[] = [
  {
    id: 'fa0-spoken-1',
    kind: 'spoken',
    level: 'A0',
    prompt: 'Say your name and say hello.',
    hintAr: 'قول اسمك وقول أهلاً.',
    keyPoints: ['name', 'greeting', 'simple words'],
  },
];

export const FALLBACK_A0_LISTEN: ListenWriteItem[] = [
  {
    id: 'fa0-listen-1',
    kind: 'listen_write',
    level: 'A0',
    audioText: 'Hello. My name is Ali.',
    answerText: 'Hello. My name is Ali.',
    hintAr: 'اسمع واكتب الجملة زي ما سمعتها.',
  },
];

export const FALLBACK_MCQ: McqItem[] = PLACEMENT_BANK.filter((question) => question.level !== 'C2').map(
  (question) => ({
    id: `fb-${question.id}`,
    kind: 'mcq' as const,
    level: question.level,
    prompt: question.question,
    options: question.options,
    correctIndex: question.correctIndex,
    skill: question.skill,
  }),
).concat(FALLBACK_A0_MCQ);

export const FALLBACK_SPOKEN: SpokenItem[] = [
  {
    id: 'fs-a1',
    kind: 'spoken',
    level: 'A1',
    prompt: 'Tell me about your family in three or four sentences.',
    hintAr: 'اتكلم عن عيلتك في 3 أو 4 جمل.',
    keyPoints: ['family members', 'present simple', 'basic adjectives'],
  },
  {
    id: 'fs-a2',
    kind: 'spoken',
    level: 'A2',
    prompt: 'What did you do last weekend? Tell me about your day.',
    hintAr: 'احكي عن آخر ويك إند بالتفصيل.',
    keyPoints: ['past simple', 'sequencing words', 'time expressions'],
  },
  {
    id: 'fs-b1',
    kind: 'spoken',
    level: 'B1',
    prompt: 'What is a job you would like to have, and why? Give two reasons.',
    hintAr: 'اتكلم عن شغل بتحبه واذكر سببين.',
    keyPoints: ['would like', 'because / so', 'comparison'],
  },
  {
    id: 'fs-b2',
    kind: 'spoken',
    level: 'B2',
    prompt: 'Some people say working from home is better than working in an office. What is your opinion?',
    hintAr: 'قول رأيك في الشغل من البيت مع أسباب.',
    keyPoints: ['opinion language', 'concession', 'examples'],
  },
  {
    id: 'fs-c1',
    kind: 'spoken',
    level: 'C1',
    prompt: 'How should a company balance profit with its responsibility to its employees?',
    hintAr: 'اتكلم عن التوازن بين الربح ومسؤولية الشركة.',
    keyPoints: ['abstract reasoning', 'hedging', 'complex clauses'],
  },
];

export const FALLBACK_LISTEN: ListenWriteItem[] = [
  {
    id: 'fl-a1',
    kind: 'listen_write',
    level: 'A1',
    audioText: 'My name is Sara and I live in Cairo.',
    answerText: 'My name is Sara and I live in Cairo.',
    hintAr: 'اسمع واكتب الجملة زي ما سمعتها.',
  },
  {
    id: 'fl-a2',
    kind: 'listen_write',
    level: 'A2',
    audioText: 'We went to the market yesterday and bought some fruit.',
    answerText: 'We went to the market yesterday and bought some fruit.',
    hintAr: 'اسمع واكتب الجملة زي ما سمعتها.',
  },
  {
    id: 'fl-b1',
    kind: 'listen_write',
    level: 'B1',
    audioText: 'If I had more time, I would learn to play the piano.',
    answerText: 'If I had more time, I would learn to play the piano.',
    hintAr: 'اسمع واكتب الجملة زي ما سمعتها.',
  },
  {
    id: 'fl-b2',
    kind: 'listen_write',
    level: 'B2',
    audioText: 'The report, which was published last week, recommends closing two of the smaller offices.',
    answerText: 'The report, which was published last week, recommends closing two of the smaller offices.',
    hintAr: 'اسمع واكتب الجملة زي ما سمعتها.',
  },
  {
    id: 'fl-c1',
    kind: 'listen_write',
    level: 'C1',
    audioText: 'Had the committee acted sooner, the delay would not have been nearly so costly.',
    answerText: 'Had the committee acted sooner, the delay would not have been nearly so costly.',
    hintAr: 'اسمع واكتب الجملة زي ما سمعتها.',
  },
];

export function fallbackFor(level: CefrLevel) {
  return {
    mcq: FALLBACK_MCQ.filter((item) => item.level === level),
    spoken: [...FALLBACK_A0_SPOKEN, ...FALLBACK_SPOKEN].filter((item) => item.level === level),
    listen_write: [...FALLBACK_A0_LISTEN, ...FALLBACK_LISTEN].filter((item) => item.level === level),
  };
}
