import { z } from 'zod';
import { AI_BUSY_MESSAGE, aiConfigured, chatJSON } from '../services/aiService';
import { JSON_ONLY_REMINDER, systemMessage, userMessage } from '../services/prompts';
import type { CefrLevel } from '../types/models';
import type { ExamKind } from './config';
import { examJudgeAgent } from './prompts';
import type { ExamAnswer, ExamItem, ExamResult, GradedItem, ListenWriteItem } from './types';

const NOT_GRADED_AR = 'التقييم الآلي مش متاح دلوقتي، فالسؤال ده محسوب غلط. جرّب تاني بعد شوية.';
const SKIP_AR = 'سيبت السؤال ده (مش عارف) وده محسوب غلط.';

const judgeSchema = z.object({
  items: z.array(
    z.object({
      id: z.string().min(1),
      correct: z.boolean(),
      why: z.string().min(1),
      modelAnswer: z.string().optional().default(''),
    }),
  ),
});

function normaliseText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s']/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function similarity(a: string, b: string): number {
  const left = normaliseText(a);
  const right = normaliseText(b);
  if (!left && !right) return 1;
  if (!left || !right) return 0;
  if (left === right) return 1;

  // Levenshtein distance over words, so a small spelling slip does not fail a whole sentence.
  const leftWords = left.split(' ');
  const rightWords = right.split(' ');
  const rows = leftWords.length + 1;
  const cols = rightWords.length + 1;
  const table: number[][] = Array.from({ length: rows }, (_, i) => Array.from({ length: cols }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      const cost = leftWords[i - 1] === rightWords[j - 1] ? 0 : 1;
      table[i][j] = Math.min(table[i - 1][j] + 1, table[i][j - 1] + 1, table[i - 1][j - 1] + cost);
    }
  }
  const distance = table[rows - 1][cols - 1];
  return 1 - distance / Math.max(leftWords.length, rightWords.length);
}

function answerText(answer: ExamAnswer): string {
  return typeof answer.answer === 'string' ? answer.answer.trim() : '';
}

/** Grades one exam. Closed items are exact; open items go to the judge, then to a local fallback. */
export async function gradeExam(
  items: ExamItem[],
  answers: ExamAnswer[],
  kind: ExamKind,
  level: CefrLevel | null,
): Promise<ExamResult> {
  const byId = new Map(answers.map((answer) => [answer.itemId, answer] as const));
  const graded: GradedItem[] = [];
  const openItems: ExamItem[] = [];

  for (const item of items) {
    const answer = byId.get(item.id);
    if (item.kind === 'mcq') {
      const given = typeof answer?.answer === 'number' ? answer.answer : null;
      const correct = given !== null && given === item.correctIndex;
      graded.push({
        itemId: item.id,
        kind: item.kind,
        level: item.level,
        correct,
        skipped: Boolean(answer?.skipped),
        graded: true,
        why: answer?.skipped ? SKIP_AR : correct ? 'إجابة صحيحة.' : 'الإجابة غلط.',
        modelAnswer: item.options[item.correctIndex] ?? '',
        givenAnswer: given === null ? '' : item.options[given] ?? '',
      });
      continue;
    }
    openItems.push(item);
  }

  if (openItems.length > 0) {
    const judged = new Map<string, { correct: boolean; why: string; modelAnswer: string }>();

    if (aiConfigured) {
      // Small batches: one big judge request runs past the answer cap and comes
      // back as broken JSON, which would leave every open answer ungraded.
      const BATCH = 5;
      for (let start = 0; start < openItems.length; start += BATCH) {
        const batch = openItems.slice(start, start + BATCH);
        try {
          const payload = {
            items: batch.map((item) => ({
              id: item.id,
              kind: item.kind,
              level: item.level,
              prompt: item.kind === 'spoken' ? item.prompt : undefined,
              audioText: item.kind === 'listen_write' ? (item as ListenWriteItem).audioText : undefined,
              expected: item.kind === 'listen_write' ? (item as ListenWriteItem).answerText : undefined,
              keyPoints: item.kind === 'spoken' ? item.keyPoints : undefined,
              answer: answerText(byId.get(item.id) ?? { itemId: item.id, answer: null, skipped: false }),
              skipped: Boolean(byId.get(item.id)?.skipped),
            })),
          };
          // Grading runs once, at the end of an exam, so it may wait for the
          // shared free-tier minute budget instead of leaving answers ungraded.
          let result: unknown = null;
          for (let attempt = 0; attempt < 3 && result === null; attempt += 1) {
            try {
              result = await chatJSON<unknown>(
                [systemMessage(examJudgeAgent(level)), userMessage(JSON.stringify(payload))],
                { temperature: 0.2, jsonReminder: JSON_ONLY_REMINDER, maxTokens: 1800, model: 'strong' },
              );
            } catch (error) {
              const reason = error instanceof Error ? error.message : String(error);
              if (!reason.includes(AI_BUSY_MESSAGE.split('\n')[0]) || attempt === 2) throw error;
              console.warn('[exam] judge waiting for the shared AI minute budget');
              await new Promise((resolve) => setTimeout(resolve, 20_000));
            }
          }
          const parsed = judgeSchema.parse(result);
          for (const entry of parsed.items) {
            judged.set(entry.id, { correct: entry.correct, why: entry.why, modelAnswer: entry.modelAnswer });
          }
        } catch (error) {
          const reason = error instanceof Error ? error.message : String(error);
          console.warn(`[exam] judge batch failed (${reason}); falling back to local comparison for it`);
        }
      }
    }

    for (const item of openItems) {
      const answer = byId.get(item.id);
      const given = answerText(answer ?? { itemId: item.id, answer: null, skipped: false });
      const skipped = Boolean(answer?.skipped) || given.length === 0;
      const fromJudge = judged.get(item.id);

      if (fromJudge && !skipped) {
        graded.push({
          itemId: item.id,
          kind: item.kind,
          level: item.level,
          correct: fromJudge.correct,
          skipped: false,
          graded: true,
          why: fromJudge.why,
          modelAnswer: fromJudge.modelAnswer,
          givenAnswer: given,
        });
        continue;
      }

      if (item.kind === 'listen_write') {
        const expected = (item as ListenWriteItem).answerText;
        const ratio = similarity(given, expected);
        const correct = ratio >= 0.8;
        graded.push({
          itemId: item.id,
          kind: item.kind,
          level: item.level,
          correct: skipped ? false : correct,
          skipped,
          graded: !skipped,
          why: skipped
            ? SKIP_AR
            : correct
              ? 'قريبة جدًا من الجملة الأصلية. اتأكد من الحروف اللي فاتتك.'
              : `الجملة الأصلية: ${expected}`,
          modelAnswer: expected,
          givenAnswer: given,
        });
        continue;
      }

      graded.push({
        itemId: item.id,
        kind: item.kind,
        level: item.level,
        correct: false,
        skipped,
        graded: false,
        why: skipped ? SKIP_AR : NOT_GRADED_AR,
        modelAnswer: item.kind === 'spoken' ? item.keyPoints.join(' / ') : '',
        givenAnswer: given,
      });
    }
  }

  const ordered = items.map((item) => graded.find((entry) => entry.itemId === item.id)).filter((entry): entry is GradedItem => Boolean(entry));
  const correctCount = ordered.filter((entry) => entry.correct).length;
  const total = ordered.length;

  return {
    kind,
    level,
    correctCount,
    total,
    scorePercent: total === 0 ? 0 : Math.round((correctCount / total) * 100),
    items: ordered,
  };
}
