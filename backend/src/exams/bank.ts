import { CURRICULUM } from '../data/curriculum';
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
  {
    id: 'fa0-mcq-4',
    kind: 'mcq',
    level: 'A0',
    prompt: 'Complete: She ___ my sister.',
    options: ['am', 'is', 'are', 'be'],
    correctIndex: 1,
    skill: 'grammar',
  },
  {
    id: 'fa0-mcq-5',
    kind: 'mcq',
    level: 'A0',
    prompt: 'Which one is a colour?',
    options: ['book', 'green', 'run', 'five'],
    correctIndex: 1,
    skill: 'vocabulary',
  },
  {
    id: 'fa0-mcq-6',
    kind: 'mcq',
    level: 'A0',
    prompt: 'What is the plural of "book"?',
    options: ['bookes', 'books', 'book', 'bookies'],
    correctIndex: 1,
    skill: 'grammar',
  },
  {
    id: 'fa0-mcq-7',
    kind: 'mcq',
    level: 'A0',
    prompt: 'Choose the number that comes after nine.',
    options: ['eight', 'ten', 'seven', 'twelve'],
    correctIndex: 1,
    skill: 'vocabulary',
  },
  {
    id: 'fa0-mcq-8',
    kind: 'mcq',
    level: 'A0',
    prompt: 'Which question asks about a place?',
    options: ['What is your name?', 'Where are you from?', 'Who is he?', 'When is it?'],
    correctIndex: 1,
    skill: 'grammar',
  },
  {
    id: 'fa0-mcq-9',
    kind: 'mcq',
    level: 'A0',
    prompt: 'Complete: They ___ happy.',
    options: ['is', 'am', 'are', 'be'],
    correctIndex: 2,
    skill: 'grammar',
  },
  {
    id: 'fa0-mcq-10',
    kind: 'mcq',
    level: 'A0',
    prompt: 'Which word means a thing near you?',
    options: ['that', 'this', 'those', 'them'],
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

export const FALLBACK_MCQ: McqItem[] = PLACEMENT_BANK.filter(
  // The placement bank now also holds listening and speaking items; an exam item
  // here is multiple choice only, so those are skipped rather than mislabelled.
  (question) => question.level !== 'C2' && question.kind === 'choice' && question.options.length === 4,
).map(
  (question) => ({
    id: `fb-${question.id}`,
    kind: 'mcq' as const,
    level: question.level,
    prompt: question.question,
    options: question.options,
    correctIndex: question.correctIndex,
    skill: question.skill as McqItem['skill'],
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

/**
 * Offline items built from each level's own lessons, so an exam still reaches its
 * full item count when the free AI tier is spent. A spoken item is the lesson's own
 * speaking task; a listen-and-write item is the lesson's first English sentence.
 */
function lessonSpoken(level: CefrLevel): SpokenItem[] {
  const entry = CURRICULUM.find((item) => item.code === level);
  if (!entry) return [];
  return entry.lessons.flatMap((lesson, index) => {
    const prompt = (lesson.task.promptEn ?? '').trim();
    if (prompt.length < 12) return [];
    return [
      {
        id: `fls-${level}-${index + 1}`,
        kind: 'spoken' as const,
        level,
        prompt,
        hintAr: 'جاوب في جملة أو جملتين بصوتك.',
        keyPoints: [lesson.titleEn],
      },
    ];
  });
}

function lessonListen(level: CefrLevel): ListenWriteItem[] {
  const entry = CURRICULUM.find((item) => item.code === level);
  if (!entry) return [];
  return entry.lessons.flatMap((lesson, index) => {
    const first = (lesson.contentEn.split(/(?<=\.)\s+/)[0] ?? '').trim();
    if (first.length < 12 || first.length > 160) return [];
    return [
      {
        id: `fll-${level}-${index + 1}`,
        kind: 'listen_write' as const,
        level,
        audioText: first,
        answerText: first,
        hintAr: 'اسمع واكتب الجملة زي ما سمعتها.',
      },
    ];
  });
}

/**
 * Offline multiple choice built from the level's own lesson sentences: one word is
 * blanked out and three other words from the same level are offered with it. Every
 * sentence in every lesson of the level is a candidate, so the level always has
 * enough questions for a full 20-item exam even when the AI tier is spent.
 */
function lessonMcq(level: CefrLevel): McqItem[] {
  const entry = CURRICULUM.find((item) => item.code === level);
  if (!entry) return [];

  const sentences: string[] = [];
  for (const lesson of entry.lessons) {
    for (const raw of lesson.contentEn.split(/(?<=[.!?])\s+/)) {
      const sentence = raw.trim();
      if (sentence.length > 20 && sentence.length < 200 && !sentences.includes(sentence)) {
        sentences.push(sentence);
      }
    }
  }

  const vocabulary = new Set<string>();
  for (const sentence of sentences) {
    for (const word of sentence.replace(/[^A-Za-z' ]/g, ' ').split(/\s+/)) {
      const clean = word.replace(/'/g, '').toLowerCase();
      if (clean.length >= 4) vocabulary.add(clean);
    }
  }
  const distractors = [...vocabulary];
  if (distractors.length < 3) return [];

  const items: McqItem[] = [];
  sentences.forEach((sentence, index) => {
    if (items.length >= 14) return;
    const tokens = sentence.split(/\s+/);
    const target = tokens.findIndex((token) => /^[A-Za-z]{4,}$/.test(token));
    if (target < 0) return;
    const answer = tokens[target];
    const answerKey = answer.toLowerCase();
    const others: string[] = [];
    for (let step = 1; step < distractors.length && others.length < 3; step += 1) {
      const candidate = distractors[(index * 3 + step) % distractors.length];
      if (candidate !== answerKey && !others.includes(candidate)) others.push(candidate);
    }
    if (others.length < 3) return;

    const options = [answer, ...others];
    options.sort((left, right) => ((left.length * 7 + index) % 5) - ((right.length * 7 + index) % 5));
    const blanked = [...tokens];
    blanked[target] = '___';
    items.push({
      id: `flm-${level}-${index + 1}`,
      kind: 'mcq',
      level,
      prompt: `Choose the missing word: ${blanked.join(' ')}`,
      options,
      correctIndex: options.indexOf(answer),
      skill: 'reading',
    });
  });
  return items;
}

export function fallbackFor(level: CefrLevel) {
  return {
    mcq: [...FALLBACK_MCQ.filter((item) => item.level === level), ...lessonMcq(level)],
    spoken: [...FALLBACK_A0_SPOKEN, ...FALLBACK_SPOKEN, ...lessonSpoken(level)].filter(
      (item) => item.level === level,
    ),
    listen_write: [...FALLBACK_A0_LISTEN, ...FALLBACK_LISTEN, ...lessonListen(level)].filter(
      (item) => item.level === level,
    ),
  };
}
