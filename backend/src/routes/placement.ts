import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/db';
import { PLACEMENT_BANK, PlacementQuestion, PlacementSkill } from '../data/placementBank';
import { authenticate } from '../middleware/authenticate';
import { aiConfigured, chatJSON } from '../services/aiService';
import { JSON_ONLY_REMINDER, PLACEMENT_TEST_AGENT, systemMessage, userMessage } from '../services/prompts';
import { CEFR_ORDER, CefrLevel, UserRow } from '../types/models';
import { AppError, asyncHandler, ok } from '../utils/http';

export const placementRouter = Router();

const AI_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const FALLBACK_CACHE_TTL_MS = 5 * 60 * 1000;

interface QuestionSet {
  questions: PlacementQuestion[];
  source: 'ai' | 'fallback';
  createdAt: number;
}

const questionSets = new Map<string, QuestionSet>();
const MAX_CACHED_SETS = 2000;
const GRADING_WINDOW_MS = 6 * 60 * 60 * 1000;

const aiQuestionSchema = z.object({
  level: z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
  question: z.string().min(5),
  options: z.array(z.string().min(1)).length(4),
  correctIndex: z.number().int().min(0).max(3),
  skill: z.enum(['grammar', 'vocabulary', 'reading']),
});

const aiPayloadSchema = z.object({ questions: z.array(aiQuestionSchema).min(8) });

function isFresh(set: QuestionSet | null): set is QuestionSet {
  if (!set) return false;
  const ttl = set.source === 'ai' ? AI_CACHE_TTL_MS : FALLBACK_CACHE_TTL_MS;
  return Date.now() - set.createdAt < ttl;
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function shuffleOptions<T extends { options: string[]; correctIndex: number }>(question: T): T {
  const order = shuffle(question.options.map((_option, index) => index));
  return {
    ...question,
    options: order.map((index) => question.options[index]),
    correctIndex: order.indexOf(question.correctIndex),
  };
}

function normalise(questions: Array<Omit<PlacementQuestion, 'id'>>): PlacementQuestion[] {
  return questions.map((question, index) => ({ ...question, id: `q${index + 1}` }));
}

async function generateWithAi(): Promise<PlacementQuestion[]> {
  const payload = await chatJSON<unknown>(
    [systemMessage(PLACEMENT_TEST_AGENT), userMessage('ولّد الأسئلة الآن.')],
    { temperature: 0.5, jsonReminder: JSON_ONLY_REMINDER },
  );
  const parsed = aiPayloadSchema.parse(payload);
  return normalise(
    parsed.questions.map((question) => ({
      level: question.level,
      question: question.question,
      options: question.options,
      correctIndex: question.correctIndex,
      skill: question.skill,
    })),
  );
}

const PLACEMENT_DRAW: Array<{ level: CefrLevel; count: number }> = [
  { level: 'A0', count: 4 },
  { level: 'A1', count: 4 },
  { level: 'A2', count: 4 },
  { level: 'B1', count: 4 },
  { level: 'B2', count: 2 },
  { level: 'C1', count: 2 },
];

function drawFromBank(): PlacementQuestion[] {
  const pool = PLACEMENT_BANK.map(({ id: _id, ...rest }) => rest);
  const picked: Array<Omit<PlacementQuestion, 'id'>> = [];
  for (const { level, count } of PLACEMENT_DRAW) {
    const inLevel = shuffle(pool.filter((question) => question.level === level));
    picked.push(...inLevel.slice(0, count));
  }
  return normalise(picked.map(shuffleOptions));
}

async function buildQuestionSet(): Promise<QuestionSet> {
  if (aiConfigured) {
    try {
      const generated = await generateWithAi();
      const questions = [...generated];
      for (const fallback of PLACEMENT_BANK) {
        if (questions.length >= 20) break;
        questions.push(fallback);
      }
      if (questions.length > generated.length) {
        console.warn(
          `[placement] AI returned ${generated.length} questions; filled ${questions.length - generated.length} from the built-in bank`,
        );
      }
      return { questions: normalise(questions).slice(0, 20), source: 'ai', createdAt: Date.now() };
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      console.warn(`[placement] AI generation failed (${reason}); using the built-in question bank`);
    }
  }

  if (!aiConfigured) console.warn('[placement] AI is not configured; using the built-in question bank');
  return {
    questions: drawFromBank(),
    source: 'fallback',
    createdAt: Date.now(),
  };
}

function trimQuestionSets(): void {
  if (questionSets.size <= MAX_CACHED_SETS) return;
  const oldest = [...questionSets.entries()].sort((a, b) => a[1].createdAt - b[1].createdAt);
  for (const [key] of oldest.slice(0, questionSets.size - MAX_CACHED_SETS)) questionSets.delete(key);
}

async function getQuestionSet(userId: string, options: { retake?: boolean } = {}): Promise<QuestionSet> {
  const existing = questionSets.get(userId) ?? null;
  if (!options.retake && isFresh(existing)) return existing;
  const set = await buildQuestionSet();
  questionSets.set(userId, set);
  trimQuestionSets();
  return set;
}

function currentQuestionSet(userId: string): QuestionSet | null {
  const set = questionSets.get(userId) ?? null;
  if (!set) return null;
  return Date.now() - set.createdAt < GRADING_WINDOW_MS ? set : null;
}

function toAnswerIndex(question: PlacementQuestion, answer: number | string): number | null {
  if (typeof answer === 'number') {
    return Number.isInteger(answer) && answer >= 0 && answer < question.options.length ? answer : null;
  }
  const trimmed = answer.trim();
  const asNumber = Number(trimmed);
  if (trimmed !== '' && Number.isInteger(asNumber) && asNumber >= 0 && asNumber < 4) return asNumber;
  const optionIndex = question.options.findIndex(
    (option) => option.trim().toLowerCase() === trimmed.toLowerCase(),
  );
  return optionIndex === -1 ? null : optionIndex;
}

function decideLevel(perLevel: Map<CefrLevel, { correct: number; total: number }>): CefrLevel {
  let determined: CefrLevel = 'A0';
  for (const level of CEFR_ORDER) {
    const stats = perLevel.get(level);
    if (!stats || stats.total === 0) break;
    if (stats.correct / stats.total >= 0.5) determined = level;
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
    const retake = req.query.retake === '1' || req.query.retake === 'true';
    const set = await getQuestionSet(req.user!.id, { retake });
    return ok(res, {
      questions: set.questions.map(({ correctIndex: _correctIndex, ...rest }) => rest),
      source: set.source,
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
    const set = currentQuestionSet(req.user!.id);
    if (!set) {
      throw new AppError('This placement test has expired. Start it again to get a fresh set of questions.', 400);
    }
    const byId = new Map(set.questions.map((question) => [question.id, question] as const));

    const perLevel = new Map<CefrLevel, { correct: number; total: number }>();
    const perSkill = new Map<PlacementSkill, { correct: number; total: number }>();
    const details: Array<{ questionId: string; level: CefrLevel; skill: PlacementSkill; correct: boolean }> = [];
    let correctCount = 0;

    for (const answer of body.answers) {
      const question = byId.get(answer.questionId);
      if (!question) continue;
      const given = toAnswerIndex(question, answer.answer);
      const correct = given !== null && given === question.correctIndex;
      if (correct) correctCount += 1;

      const levelStats = perLevel.get(question.level) ?? { correct: 0, total: 0 };
      levelStats.total += 1;
      if (correct) levelStats.correct += 1;
      perLevel.set(question.level, levelStats);

      const skillStats = perSkill.get(question.skill) ?? { correct: 0, total: 0 };
      skillStats.total += 1;
      if (correct) skillStats.correct += 1;
      perSkill.set(question.skill, skillStats);

      details.push({ questionId: question.id, level: question.level, skill: question.skill, correct });
    }

    if (details.length === 0) {
      throw new AppError('None of the submitted answers matched the current question set', 400);
    }

    const level = decideLevel(perLevel);
    const { strengths, weaknesses } = summariseSkills(perSkill);
    const user: UserRow = req.user!;

    await query(
      'UPDATE users SET current_level = $2, placement_done = TRUE WHERE id = $1',
      [user.id, level],
    );
    await query(
      `INSERT INTO placement_results (user_id, level_determined, details)
       VALUES ($1, $2, $3)`,
      [
        user.id,
        level,
        JSON.stringify({
          source: set.source,
          correctCount,
          total: details.length,
          perLevel: Object.fromEntries(perLevel),
          perSkill: Object.fromEntries(perSkill),
          strengths,
          weaknesses,
          answers: details,
        }),
      ],
    );

    const review = body.answers
      .map((answer) => {
        const question = byId.get(answer.questionId);
        if (!question) return null;
        const given = toAnswerIndex(question, answer.answer);
        return {
          questionId: question.id,
          question: question.question,
          options: question.options,
          correctIndex: question.correctIndex,
          correctAnswer: question.options[question.correctIndex] ?? '',
          givenIndex: given,
          givenAnswer: given === null ? '' : question.options[given] ?? '',
          correct: given !== null && given === question.correctIndex,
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
      source: set.source,
      review,
    });
  }),
);
