import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/db';
import {
  CHOICE_DRAW,
  ORAL_DRAW,
  PLACEMENT_BANK_VERSION,
  PLACEMENT_POOL,
  PlacementKind,
  PlacementQuestion,
  PlacementSkill,
} from '../data/placementBank';
import { authenticate } from '../middleware/authenticate';
import { GUEST_PLACEMENT_ATTEMPTS } from '../middleware/guestLimits';
import { aiConfigured, chatJSON } from '../services/aiService';
import { JSON_ONLY_REMINDER, systemMessage, userMessage } from '../services/prompts';
import { CEFR_ORDER, CefrLevel, UserRow } from '../types/models';
import { AppError, asyncHandler, ok } from '../utils/http';

export const placementRouter = Router();

interface Paper {
  questions: PlacementQuestion[];
  createdAt: number;
}

const papers = new Map<string, Paper>();
const MAX_CACHED_PAPERS = 4000;

/**
 * A small deterministic generator. The paper is drawn from the user's own seed, so
 * the same account always gets the same paper - the learner can trust the result -
 * while two accounts get different ones. No AI call is involved, so a paper cannot
 * change between two requests either.
 */
function seededRandom(seed: string): () => number {
  let hash = 1779033703 ^ seed.length;
  for (let index = 0; index < seed.length; index += 1) {
    hash = Math.imul(hash ^ seed.charCodeAt(index), 3432918353);
    hash = (hash << 13) | (hash >>> 19);
  }
  let state = hash >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

function seededPick<T>(items: T[], count: number, random: () => number): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy.slice(0, count);
}

function seededShuffleOptions(question: PlacementQuestion, random: () => number): PlacementQuestion {
  if (question.kind !== 'choice' || question.options.length < 2) return question;
  const order = question.options.map((_option, index) => index);
  for (let index = order.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [order[index], order[swap]] = [order[swap], order[index]];
  }
  return {
    ...question,
    options: order.map((index) => question.options[index]),
    correctIndex: order.indexOf(question.correctIndex),
  };
}

function drawPaper(userId: string): PlacementQuestion[] {
  const random = seededRandom(`${userId}:placement:v${PLACEMENT_BANK_VERSION}`);
  const byKind = (kind: PlacementKind) => PLACEMENT_POOL.filter((question) => question.kind === kind);

  const choices: PlacementQuestion[] = [];
  for (const { level, count } of CHOICE_DRAW) {
    const inLevel = byKind('choice').filter((question) => question.level === level);
    choices.push(...seededPick(inLevel, count, random));
  }

  // One item per level, drawn from that level's own items, so the spoken and heard
  // parts each walk up the same ladder and always total ORAL_DRAW.length items.
  const onePerLevel = (kind: PlacementKind) =>
    ORAL_DRAW.map((level) => seededPick(byKind(kind).filter((question) => question.level === level), 1, random)[0]).filter(
      (question): question is PlacementQuestion => Boolean(question),
    );

  const speakingInOrder = onePerLevel('speaking');
  const listeningInOrder = onePerLevel('listening');

  const ordered = [
    ...choices.map((question) => seededShuffleOptions(question, random)),
    ...speakingInOrder,
    ...listeningInOrder,
  ];

  return ordered.map((question, index) => ({ ...question, id: `${question.id}-${index + 1}` }));
}

function paperFor(userId: string): Paper {
  const key = `${userId}:v${PLACEMENT_BANK_VERSION}`;
  const cached = papers.get(key);
  if (cached) return cached;
  const paper = { questions: drawPaper(userId), createdAt: Date.now() };
  papers.set(key, paper);
  if (papers.size > MAX_CACHED_PAPERS) {
    const oldest = [...papers.entries()].sort((a, b) => a[1].createdAt - b[1].createdAt);
    for (const [entry] of oldest.slice(0, papers.size - MAX_CACHED_PAPERS)) papers.delete(entry);
  }
  return paper;
}

/** What the learner may see: never the answer key, never the reference answer. */
function publicQuestion(question: PlacementQuestion) {
  return {
    id: question.id,
    level: question.level,
    kind: question.kind,
    question: question.question,
    options: question.options,
    skill: question.skill,
    // The device reads this out loud for a listening item, so the client needs it.
    speakText: question.kind === 'listening' ? question.speakText : undefined,
  };
}

const DIGIT_WORDS: Record<string, string> = {
  '0': 'zero',
  '1': 'one',
  '2': 'two',
  '3': 'three',
  '4': 'four',
  '5': 'five',
  '6': 'six',
  '7': 'seven',
  '8': 'eight',
  '9': 'nine',
  '10': 'ten',
  '11': 'eleven',
  '12': 'twelve',
  '20': 'twenty',
  '30': 'thirty',
};

function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .map((token) => DIGIT_WORDS[token] ?? token)
    .filter(Boolean);
}

/**
 * Listening is typed from what was heard, so it is graded on meaning rather than
 * an exact string: most of the reference words have to be there, in any order.
 */
function heardEnough(expected: string, given: string): boolean {
  const target = words(expected);
  const said = new Set(words(given));
  if (target.length === 0 || said.size === 0) return false;
  const hits = target.filter((token) => said.has(token)).length;
  return hits / target.length >= 0.6;
}

/** Speaking fallback when the AI cannot grade: most of the expected ideas are there. */
function saidEnough(question: PlacementQuestion, given: string): boolean {
  const groups = question.keywords ?? [];
  if (groups.length === 0) return words(given).length >= 6;
  const said = new Set(words(given));
  const matched = groups.filter((group) => group.split('|').some((option) => said.has(option.trim().toLowerCase()))).length;
  return matched / groups.length >= 0.5;
}

interface SpeakingGrade {
  id: string;
  pass: boolean;
}

const speakingGradeSchema = z.object({
  results: z.array(z.object({ id: z.string(), pass: z.boolean() })),
});

/**
 * The five spoken answers are graded together in one call, so the spoken part costs
 * a single request rather than five. If the provider is unavailable the keyword
 * check above decides instead, and the result says which way it was graded.
 */
async function gradeSpeakingWithAi(
  items: Array<{ question: PlacementQuestion; answer: string }>,
): Promise<Map<string, boolean> | null> {
  if (!aiConfigured || items.length === 0) return null;
  try {
    const payload = await chatJSON<unknown>(
      [
        systemMessage(
          'أنت مصحح اختبار تحديد مستوى إنجليزي لمتحدث عربي. لكل بند: مستوى CEFR، والمطلوب من المتعلم، والإجابة المرجعية، وإجابة المتعلم (نص محوّل من كلامه). ' +
            'احكم هل إجابته كافية لمستواه: هل فهم المطلوب وأجاب إجابة مفهومة ومناسبة للمستوى؟ لا تشترط تطابق النص، ولا تعاقب على أخطاء بسيطة تحت مستوى البند. ' +
            'أعد JSON فقط: {"results":[{"id":"...","pass":true}]} بنفس ترتيب البنود، من غير أي كلام إضافي.',
        ),
        userMessage(
          JSON.stringify(
            items.map(({ question, answer }) => ({
              id: question.id,
              level: question.level,
              task: question.question,
              reference: question.expected ?? '',
              answer,
            })),
          ),
        ),
      ],
      { temperature: 0.1, jsonReminder: JSON_ONLY_REMINDER, model: 'strong' },
    );
    const parsed = speakingGradeSchema.parse(payload);
    const grades = new Map<string, boolean>();
    for (const result of parsed.results) grades.set(result.id, result.pass);
    return grades;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.warn(`[placement] speaking grading fell back to the keyword check (${reason})`);
    return null;
  }
}

/**
 * The level walks up while the learner is holding that level. Both halves have to
 * hold: the level as a whole, and the multiple-choice items, which are the reading
 * and grammar spine of the curriculum. Without that second condition a learner who
 * speaks and listens well but cannot read the level would be placed above it, and
 * the lessons that follow would be the wrong ones.
 */
function decideLevel(
  perLevel: Map<CefrLevel, { correct: number; total: number }>,
  perLevelChoice: Map<CefrLevel, { correct: number; total: number }>,
): CefrLevel {
  let determined: CefrLevel = 'A0';
  for (const level of CEFR_ORDER) {
    const stats = perLevel.get(level);
    if (!stats || stats.total === 0) break;
    const choiceStats = perLevelChoice.get(level);
    const levelHeld = stats.correct / stats.total >= 0.5;
    const readingHeld = !choiceStats || choiceStats.total === 0 ? true : choiceStats.correct / choiceStats.total >= 0.5;
    if (levelHeld && readingHeld) determined = level;
    else break;
  }
  return determined;
}

function summariseSkills(
  perSkill: Map<PlacementSkill, { correct: number; total: number }>,
): { strengths: PlacementSkill[]; weaknesses: PlacementSkill[] } {
  const strengths: PlacementSkill[] = [];
  const weaknesses: PlacementSkill[] = [];
  for (const [skill, stats] of perSkill) {
    if (stats.total === 0) continue;
    const ratio = stats.correct / stats.total;
    if (ratio >= 0.7) strengths.push(skill);
    if (ratio < 0.5) weaknesses.push(skill);
  }
  return { strengths, weaknesses };
}

placementRouter.get(
  '/questions',
  authenticate,
  asyncHandler(async (req, res) => {
    // Retaking keeps the same paper on purpose: the result has to be comparable.
    const paper = paperFor(req.user!.id);
    return ok(res, {
      questions: paper.questions.map(publicQuestion),
      source: 'bank',
      version: PLACEMENT_BANK_VERSION,
    });
  }),
);

const submitSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        answer: z.union([z.number(), z.string()]),
      }),
    )
    .min(1),
});

placementRouter.post(
  '/submit',
  authenticate,
  asyncHandler(async (req, res) => {
    const body = submitSchema.parse(req.body);
    const user0 = req.user!;
    if (user0.email.toLowerCase().endsWith('@guest.local')) {
      const { rows } = await query<{ n: number }>('SELECT count(*)::int AS n FROM placement_results WHERE user_id = $1', [
        user0.id,
      ]);
      if ((rows[0]?.n ?? 0) >= GUEST_PLACEMENT_ATTEMPTS) {
        throw new AppError('جربت اختبار المستوى كضيف. اعمل حساب مجاني عشان تعيده وتحفظ نتيجتك.', 429);
      }
    }
    // The placement test keeps its own two-attempt ceiling, so it does not also spend
    // the guest's chat allowance: a guest always gets his placement result.
    const paper = paperFor(req.user!.id);
    const byId = new Map(paper.questions.map((question) => [question.id, question] as const));

    const answerFor = (id: string) => body.answers.find((entry) => entry.questionId === id)?.answer;

    const speakingItems = paper.questions
      .filter((question) => question.kind === 'speaking')
      .map((question) => {
        const given = answerFor(question.id);
        return { question, answer: typeof given === 'string' ? given : '' };
      });
    const speakingGrades = await gradeSpeakingWithAi(speakingItems.filter((item) => item.answer.trim().length > 0));
    const usedAi = speakingGrades !== null;

    const perLevel = new Map<CefrLevel, { correct: number; total: number }>();
    const perLevelChoice = new Map<CefrLevel, { correct: number; total: number }>();
    const perSkill = new Map<PlacementSkill, { correct: number; total: number }>();
    const perKind = new Map<PlacementKind, { correct: number; total: number }>();
    const details: Array<{
      questionId: string;
      level: CefrLevel;
      skill: PlacementSkill;
      kind: PlacementKind;
      correct: boolean;
    }> = [];
    let correctCount = 0;

    for (const question of paper.questions) {
      const given = answerFor(question.id);
      let correct = false;

      if (question.kind === 'choice') {
        const asNumber = typeof given === 'number' ? given : Number(given);
        correct =
          Number.isInteger(asNumber) && asNumber >= 0 && asNumber < question.options.length
            ? asNumber === question.correctIndex
            : false;
      } else if (typeof given === 'string' && given.trim().length > 0) {
        if (question.kind === 'listening') {
          correct = heardEnough(question.expected ?? question.speakText ?? '', given);
        } else {
          const fromAi = speakingGrades?.get(question.id);
          correct = fromAi === undefined ? saidEnough(question, given) : fromAi;
        }
      }

      if (correct) correctCount += 1;

      const levelStats = perLevel.get(question.level) ?? { correct: 0, total: 0 };
      levelStats.total += 1;
      if (correct) levelStats.correct += 1;
      perLevel.set(question.level, levelStats);

      if (question.kind === 'choice') {
        const choiceStats = perLevelChoice.get(question.level) ?? { correct: 0, total: 0 };
        choiceStats.total += 1;
        if (correct) choiceStats.correct += 1;
        perLevelChoice.set(question.level, choiceStats);
      }

      const skillStats = perSkill.get(question.skill) ?? { correct: 0, total: 0 };
      skillStats.total += 1;
      if (correct) skillStats.correct += 1;
      perSkill.set(question.skill, skillStats);

      const kindStats = perKind.get(question.kind) ?? { correct: 0, total: 0 };
      kindStats.total += 1;
      if (correct) kindStats.correct += 1;
      perKind.set(question.kind, kindStats);

      details.push({
        questionId: question.id,
        level: question.level,
        skill: question.skill,
        kind: question.kind,
        correct,
      });
    }

    if (details.length === 0) {
      throw new AppError('None of the submitted answers matched the current paper', 400);
    }

    const level = decideLevel(perLevel, perLevelChoice);
    const { strengths, weaknesses } = summariseSkills(perSkill);
    const user: UserRow = req.user!;

    await query('UPDATE users SET current_level = $2, placement_done = TRUE WHERE id = $1', [user.id, level]);
    await query(`INSERT INTO placement_results (user_id, level_determined, details) VALUES ($1, $2, $3)`, [
      user.id,
      level,
      JSON.stringify({
        source: 'bank',
        bankVersion: PLACEMENT_BANK_VERSION,
        speakingGradedBy: usedAi ? 'ai' : 'keywords',
        correctCount,
        total: details.length,
        perLevel: Object.fromEntries(perLevel),
        perLevelChoice: Object.fromEntries(perLevelChoice),
        perSkill: Object.fromEntries(perSkill),
        perKind: Object.fromEntries(perKind),
        strengths,
        weaknesses,
        answers: details,
      }),
    ]);

    const review = paper.questions
      .map((question) => {
        const given = answerFor(question.id);
        const detail = details.find((item) => item.questionId === question.id);
        if (!detail) return null;
        const givenAnswer =
          question.kind === 'choice'
            ? (() => {
                const asNumber = typeof given === 'number' ? given : Number(given);
                return Number.isInteger(asNumber) && question.options[asNumber] ? question.options[asNumber] : '';
              })()
            : typeof given === 'string'
              ? given
              : '';
        return {
          questionId: question.id,
          question: question.question,
          kind: question.kind,
          options: question.options,
          correctIndex: question.correctIndex,
          correctAnswer:
            question.kind === 'choice'
              ? (question.options[question.correctIndex] ?? '')
              : (question.expected ?? question.speakText ?? ''),
          givenAnswer,
          correct: detail.correct,
          skill: question.skill,
          level: question.level,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    return ok(res, {
      level,
      strengths,
      weaknesses,
      correctCount,
      total: details.length,
      source: 'bank',
      perKind: Object.fromEntries(perKind),
      speakingGradedBy: usedAi ? 'ai' : 'keywords',
      review,
    });
  }),
);
