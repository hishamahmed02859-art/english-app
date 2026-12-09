import { z } from 'zod';
import { GLOSSARY } from '../data/glossary';
import { CefrLevel, LessonRow } from '../types/models';
import { aiConfigured, chatJSON } from './aiService';
import { JSON_ONLY_REMINDER, PRACTICE_AGENT, systemMessage, userMessage } from './prompts';

export type PracticeKind = 'sentence' | 'gapfill' | 'audio' | 'visual';

export const PRACTICE_KINDS: PracticeKind[] = ['sentence', 'gapfill', 'audio', 'visual'];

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

function seededShuffle<T>(items: T[], seed: number): T[] {
  const copy = [...items];
  let state = seed || 1;
  for (let index = copy.length - 1; index > 0; index -= 1) {
    state = (state * 1103515245 + 12345) % 2147483648;
    const target = state % (index + 1);
    [copy[index], copy[target]] = [copy[target], copy[index]];
  }
  return copy;
}

export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((sentence) => sentence.replace(/\s+/g, ' ').trim())
    .filter((sentence) => {
      const words = sentence.split(' ').filter(Boolean);
      if (words.length < 4 || words.length > 14) return false;
      if (!/^[A-Za-z"'(]/.test(sentence)) return false;
      // Heading-style lines ("Common greetings: Hello, Hi.") make bad word-order puzzles.
      if (sentence.includes(':')) return false;
      return true;
    });
}

function pickSentences(lesson: LessonRow, count: number): string[] {
  return splitSentences(lesson.content_en).slice(0, count);
}

function buildSentenceExercises(lesson: LessonRow): PracticeExercise[] {
  return pickSentences(lesson, 4).map((sentence, index) => ({
    id: `s${index + 1}`,
    sentence,
    words: seededShuffle(sentence.replace(/[.]$/, '').split(' '), lesson.id + index + 1),
    translationAr: null,
  }));
}

function buildGapfillExercises(lesson: LessonRow): PracticeExercise[] {
  const sentences = pickSentences(lesson, 5);
  const wordPool = sentences
    .flatMap((sentence) => sentence.replace(/[^A-Za-z\s']/g, '').split(/\s+/))
    .filter((word) => word.length >= 4);

  return sentences.map((sentence, index) => {
    const words = sentence.split(' ');
    let targetIndex = -1;
    let targetWord = '';
    words.forEach((word, position) => {
      const clean = word.replace(/[^A-Za-z']/g, '');
      if (clean.length >= 4 && clean.length > targetWord.length) {
        targetIndex = position;
        targetWord = clean;
      }
    });
    if (targetIndex === -1) targetIndex = words.length - 1;

    const blanked = words.map((word, position) => (position === targetIndex ? '___' : word)).join(' ');
    const distractors = seededShuffle(
      wordPool.filter((word) => word.toLowerCase() !== targetWord.toLowerCase()),
      lesson.id + index + 7,
    ).slice(0, 3);
    const options = seededShuffle([targetWord, ...distractors], lesson.id + index + 3);

    return {
      id: `g${index + 1}`,
      sentence: blanked,
      options,
      correctIndex: options.findIndex((option) => option === targetWord),
      translationAr: null,
    };
  });
}

function buildAudioExercises(lesson: LessonRow): PracticeExercise[] {
  return pickSentences(lesson, 5).map((sentence, index) => ({
    id: `a${index + 1}`,
    sentence,
    translationAr: null,
  }));
}

function buildVisualExercises(lesson: LessonRow): PracticeExercise[] {
  const content = `${lesson.content_en} ${lesson.title_en}`.toLowerCase();
  const matched = GLOSSARY.filter((entry) => content.includes(entry.word));
  const pool = matched.length >= 4 ? matched : GLOSSARY;
  const start = lesson.id % Math.max(pool.length - 6, 1);
  return pool.slice(start, start + 6).map((entry, index) => ({
    id: `v${index + 1}`,
    word: entry.word,
    arabic: entry.arabic,
    emoji: entry.emoji,
  }));
}

export function buildFallbackPractice(kind: PracticeKind, lesson: LessonRow): PracticeSet {
  const exercises =
    kind === 'sentence'
      ? buildSentenceExercises(lesson)
      : kind === 'gapfill'
        ? buildGapfillExercises(lesson)
        : kind === 'audio'
          ? buildAudioExercises(lesson)
          : buildVisualExercises(lesson);

  if (exercises.length === 0) {
    return { kind: 'visual', source: 'fallback', exercises: buildVisualExercises(lesson) };
  }
  return { kind, source: 'fallback', exercises };
}

const sentenceSchema = z.object({
  exercises: z.array(z.object({ sentence: z.string().min(5), translation_ar: z.string().optional() })).min(1),
});

const gapfillSchema = z.object({
  exercises: z
    .array(
      z.object({
        sentence: z.string().min(5),
        options: z.array(z.string()).min(2),
        correctIndex: z.number().int().min(0),
        translation_ar: z.string().optional(),
      }),
    )
    .min(1),
});

const audioSchema = z.object({
  exercises: z.array(z.object({ sentence: z.string().min(3), translation_ar: z.string().optional() })).min(1),
});

const visualSchema = z.object({
  exercises: z
    .array(z.object({ word: z.string().min(1), arabic: z.string().min(1), emoji: z.string().min(1) }))
    .min(1),
});

/**
 * The AI sometimes returns sentences with a blank in them ("I ___ to school").
 * Those make a word-ordering puzzle that can never be answered, so they are
 * dropped and the built-in generator takes over when nothing usable is left.
 */
function cleanPracticeSentence(text: string): string | null {
  const trimmed = text.replace(/\s+/g, ' ').trim();
  if (trimmed.length < 5) return null;
  if (/_{2,}|\[\s*\]|\(\s*\)/.test(trimmed)) return null;
  if (!/[A-Za-z]/.test(trimmed)) return null;
  if (trimmed.split(' ').filter(Boolean).length < 3) return null;
  return trimmed;
}

function normaliseAiExercises(kind: PracticeKind, payload: unknown, lesson: LessonRow): PracticeExercise[] {
  if (kind === 'sentence') {
    const parsed = sentenceSchema.parse(payload);
    const usable = parsed.exercises
      .map((item) => ({ sentence: cleanPracticeSentence(item.sentence), translationAr: item.translation_ar ?? null }))
      .filter((item): item is { sentence: string; translationAr: string | null } => item.sentence !== null);
    if (usable.length === 0) throw new Error('AI returned no usable sentences');
    return usable.map((item, index) => ({
      id: `s${index + 1}`,
      sentence: item.sentence,
      words: seededShuffle(item.sentence.replace(/[.]$/, '').split(' '), lesson.id + index + 1),
      translationAr: item.translationAr,
    }));
  }
  if (kind === 'gapfill') {
    const parsed = gapfillSchema.parse(payload);
    const withBlanks = parsed.exercises.filter((item) => /_{2,}/.test(item.sentence));
    if (withBlanks.length === 0) throw new Error('AI returned no gap-fill sentences');
    return withBlanks.map((item, index) => ({
      id: `g${index + 1}`,
      sentence: item.sentence,
      options: item.options,
      correctIndex: Math.min(item.correctIndex, item.options.length - 1),
      translationAr: item.translation_ar ?? null,
    }));
  }
  if (kind === 'audio') {
    const parsed = audioSchema.parse(payload);
    const usable = parsed.exercises
      .map((item) => ({ sentence: cleanPracticeSentence(item.sentence), translationAr: item.translation_ar ?? null }))
      .filter((item): item is { sentence: string; translationAr: string | null } => item.sentence !== null);
    if (usable.length === 0) throw new Error('AI returned no usable sentences');
    return usable.map((item, index) => ({
      id: `a${index + 1}`,
      sentence: item.sentence,
      translationAr: item.translationAr,
    }));
  }
  const parsed = visualSchema.parse(payload);
  return parsed.exercises.map((item, index) => ({
    id: `v${index + 1}`,
    word: item.word,
    arabic: item.arabic,
    emoji: item.emoji,
  }));
}

export async function generatePractice(
  kind: PracticeKind,
  lesson: LessonRow,
  level: CefrLevel,
): Promise<PracticeSet> {
  if (aiConfigured) {
    try {
      const payload = await chatJSON<unknown>(
        [
          systemMessage(PRACTICE_AGENT(kind, lesson.title_en, level, `${lesson.content_en}\n${lesson.content_ar}`)),
          userMessage('ولّد التمرين الآن.'),
        ],
        { temperature: 0.7, jsonReminder: JSON_ONLY_REMINDER },
      );
      const exercises = normaliseAiExercises(kind, payload, lesson);
      if (exercises.length > 0) return { kind, source: 'ai', exercises };
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      console.warn(`[practice] AI generation failed for ${kind} (${reason}); using the built-in generator`);
    }
  }
  return buildFallbackPractice(kind, lesson);
}
