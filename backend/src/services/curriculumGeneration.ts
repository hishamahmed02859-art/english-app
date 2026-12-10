import { z } from 'zod';
import { query } from '../config/db';
import { aiBudgetSnapshot, chatJSON } from './aiService';
import { CURRICULUM_LESSON_AGENT, JSON_ONLY_REMINDER, systemMessage, userMessage } from './prompts';
import { PLAN } from '../data/curriculum/planData';

export type GenerationSummary = {
  level: string;
  generated: number;
  remaining: number;
  stoppedReason: string | null;
  titles: string[];
  errors: string[];
  budget: { requests: number; tokens: number };
};

const answerSchema = z.object({
  content_ar: z.string().min(20),
  content_en: z.string().min(20),
  task_prompt_ar: z.string().min(3),
  task_prompt_en: z.string().min(3),
  content_extra_ar: z.string().default(''),
  content_extra_en: z.string().default(''),
  task_type: z.enum(['writing', 'speaking', 'reading', 'listening', 'quiz']).default('writing'),
  ai_grading_criteria: z.string().min(3),
});

function normaliseTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Writes the next lessons of a level straight into the database, in plan order,
 * skipping anything the level already teaches. Runs a handful per request so a
 * batch never sits on one long HTTP call, and stops before the shared free-tier
 * allowance is spent.
 */
const running = new Set<string>();

export function isGenerating(levelCode: string): boolean {
  return running.has(levelCode.toUpperCase());
}

export async function generateLevelLessons(
  levelCode: string,
  count: number,
  gapMs: number,
): Promise<GenerationSummary> {
  const level = levelCode.toUpperCase();
  if (running.has(level)) {
    return {
      level,
      generated: 0,
      remaining: 0,
      stoppedReason: 'A generation run for this level is already in progress',
      titles: [],
      errors: [],
      budget: aiBudgetSnapshot(),
    };
  }
  running.add(level);
  try {
    return await runGeneration(level, count, gapMs);
  } finally {
    running.delete(level);
  }
}

async function runGeneration(level: string, count: number, gapMs: number): Promise<GenerationSummary> {
  const planned = PLAN[level] ?? [];
  const budgetStart = aiBudgetSnapshot();
  const summary: GenerationSummary = {
    level,
    generated: 0,
    remaining: planned.length,
    stoppedReason: null,
    titles: [],
    errors: [],
    budget: { requests: budgetStart.requests, tokens: budgetStart.tokens },
  };

  const levelRow = await query<{ id: number }>('SELECT id FROM levels WHERE code = $1', [level]);
  if (levelRow.rows.length === 0) {
    summary.stoppedReason = `Level ${level} was not found`;
    return summary;
  }
  const levelId = levelRow.rows[0].id;

  const existing = await query<{ title_ar: string; title_en: string; "order": number }>(
    'SELECT title_ar, title_en, "order" FROM lessons WHERE level_id = $1 ORDER BY "order" ASC',
    [levelId],
  );
  const taughtTitles = new Set(existing.rows.map((row) => normaliseTitle(row.title_en)));
  let nextOrder = existing.rows.reduce((max, row) => Math.max(max, row.order), 0) + 1;
  const taught: string[] = existing.rows.map((row) => `${row.title_ar} (${row.title_en})`);

  const pending = planned.filter((lesson) => !taughtTitles.has(normaliseTitle(lesson.titleEn)));
  summary.remaining = pending.length;

  let failures = 0;

  for (const lesson of pending) {
    if (summary.generated >= count) break;

    const budget = aiBudgetSnapshot();
    summary.budget = { requests: budget.requests, tokens: budget.tokens };
    if (budget.requests > 850) {
      summary.stoppedReason = 'Daily request allowance is nearly used up';
      break;
    }
    if (failures >= 2) {
      summary.stoppedReason = 'Two failures in a row, stopping here';
      break;
    }

    try {
      let parsed: z.infer<typeof answerSchema> | null = null;
      for (let attempt = 1; attempt <= 2; attempt += 1) {
        const payload = await chatJSON<unknown>(
          [
            systemMessage(
              CURRICULUM_LESSON_AGENT(level, lesson.order, lesson.titleAr, lesson.titleEn, lesson.focus, taught),
            ),
            userMessage(
              attempt === 1
                ? 'اكتب الدرس الآن بالشكل المطلوب.'
                : 'الدرس اللي فات مش بالشكل المطلوب. اكتبه تاني قصير ومباشر: الشرح وأمثلة ومفردات بس، من ٦ إلى ٩ سطور، من غير أي رموز ماركداون.',
            ),
          ],
          { temperature: attempt === 1 ? 0.6 : 0.7, jsonReminder: JSON_ONLY_REMINDER, interactive: false, maxTokens: 2600 },
        );
        const candidate = answerSchema.parse(payload);
        parsed = candidate;
        const shortEnough =
          candidate.content_ar.length >= 220 &&
          candidate.content_ar.length <= 1100 &&
          candidate.content_en.length >= 220 &&
          candidate.content_en.length <= 1100;
        if (shortEnough || attempt === 2) break;
      }
      if (!parsed) throw new Error('The lesson came back empty');

      const inserted = await query<{ id: number }>(
        `INSERT INTO lessons
           (level_id, title_ar, title_en, content_ar, content_en, content_extra_ar,
            content_extra_en, video_id, video_start_sec, video_end_sec, "order", is_locked, source)
         VALUES ($1,$2,$3,$4,$5,$6,$7,'nSrjNHK6slw',0,0,$8,$9,'long-track')
         RETURNING id`,
        [
          levelId,
          lesson.titleAr,
          lesson.titleEn,
          parsed.content_ar,
          parsed.content_en,
          parsed.content_extra_ar,
          parsed.content_extra_en,
          nextOrder,
          nextOrder > 1,
        ],
      );
      const lessonId = inserted.rows[0].id;

      await query(
        `INSERT INTO tasks (lesson_id, type, prompt_ar, prompt_en, correct_answer, ai_grading_criteria)
         VALUES ($1,$2,$3,$4,NULL,$5)`,
        [lessonId, parsed.task_type, parsed.task_prompt_ar, parsed.task_prompt_en, parsed.ai_grading_criteria],
      );

      nextOrder += 1;
      summary.generated += 1;
      summary.titles.push(lesson.titleEn);
      taught.push(`${lesson.titleAr} (${lesson.titleEn})`);
      failures = 0;
    } catch (error) {
      failures += 1;
      const reason = error instanceof Error ? error.message : String(error);
      summary.errors.push(`${lesson.titleEn}: ${reason.slice(0, 300)}`);
      console.warn(`[curriculum] ${level} ${lesson.titleEn} failed: ${reason}`);
    }

    if (gapMs > 0) await sleep(gapMs);
  }

  const after = aiBudgetSnapshot();
  summary.budget = { requests: after.requests, tokens: after.tokens };
  summary.remaining = pending.length - summary.generated;
  return summary;
}
