import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import { closePool } from '../config/db';
import { aiBudgetSnapshot, aiConfigured, chatJSON } from '../services/aiService';
import { CURRICULUM } from '../data/curriculum';
import { CURRICULUM_LESSON_AGENT, JSON_ONLY_REMINDER, systemMessage, userMessage } from '../services/prompts';

/**
 * Builds the long track lesson by lesson from src/data/curriculum/plan.json.
 * Progress is saved after every lesson, so the job can be stopped and resumed
 * (the free tier only allows so many requests a day).
 *
 *   npm run generate-curriculum              # fill whatever is missing
 *   npm run generate-curriculum -- A1 A2     # only these levels
 *   npm run generate-curriculum -- --dry-run
 */

const planPath = path.resolve(__dirname, '../data/curriculum/plan.json');
const outDir = path.resolve(__dirname, '../data/curriculum/generated');

interface PlanLesson {
  order: number;
  titleAr: string;
  titleEn: string;
  focus: string;
}

interface GeneratedLesson {
  order: number;
  titleAr: string;
  titleEn: string;
  focus: string;
  contentAr: string;
  contentEn: string;
  taskPromptAr: string;
  taskPromptEn: string;
  taskType: 'writing' | 'speaking' | 'reading' | 'listening' | 'quiz';
  criteria: string;
}

const answerSchema = z.object({
  content_ar: z.string().min(20),
  content_en: z.string().min(20),
  task_prompt_ar: z.string().min(3),
  task_prompt_en: z.string().min(3),
  task_type: z.enum(['writing', 'speaking', 'reading', 'listening', 'quiz']).default('writing'),
  ai_grading_criteria: z.string().min(3),
});

function readGenerated(level: string): GeneratedLesson[] {
  const file = path.join(outDir, `${level}.json`);
  if (!fs.existsSync(file)) return [];
  return JSON.parse(fs.readFileSync(file, 'utf8')) as GeneratedLesson[];
}

function writeGenerated(level: string, lessons: GeneratedLesson[]): void {
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, `${level}.json`), `${JSON.stringify(lessons, null, 1)}\n`, 'utf8');
}

function normaliseTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function handWrittenFor(level: string, titleEn: string): GeneratedLesson | null {
  const seeded = CURRICULUM.find((entry) => entry.code === level);
  const wanted = normaliseTitle(titleEn);
  const match = seeded?.lessons.find((lesson) => normaliseTitle(lesson.titleEn) === wanted);
  if (!match) return null;
  return {
    order: 0,
    titleAr: match.titleAr,
    titleEn: match.titleEn,
    focus: 'منهج مكتوب',
    contentAr: match.contentAr,
    contentEn: match.contentEn,
    taskPromptAr: match.task.promptAr,
    taskPromptEn: match.task.promptEn,
    taskType: match.task.type,
    criteria: match.task.criteria,
  };
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const only = args.filter((arg) => !arg.startsWith('--')).map((arg) => arg.toUpperCase());
  const plan = JSON.parse(fs.readFileSync(planPath, 'utf8')) as Record<string, PlanLesson[]>;

  if (!dryRun && !aiConfigured) {
    console.log('[curriculum] AI is not configured, so nothing can be generated right now');
    return;
  }

  let made = 0;
  let reused = 0;
  let failures = 0;

  for (const [level, lessons] of Object.entries(plan)) {
    if (only.length > 0 && !only.includes(level)) continue;
    const done = readGenerated(level);
    const byOrder = new Map(done.map((lesson) => [lesson.order, lesson]));
    const taught: string[] = [];

    for (const lesson of lessons) {
      const existing = byOrder.get(lesson.order);
      if (existing) {
        taught.push(`${lesson.titleAr} (${lesson.titleEn})`);
        continue;
      }

      const hand = handWrittenFor(level, lesson.titleEn);
      if (hand) {
        byOrder.set(lesson.order, { ...hand, order: lesson.order, focus: lesson.focus });
        taught.push(`${lesson.titleAr} (${lesson.titleEn})`);
        reused += 1;
        writeGenerated(level, [...byOrder.values()].sort((a, b) => a.order - b.order));
        continue;
      }

      if (dryRun) {
        console.log(`[dry-run] ${level} #${lesson.order} ${lesson.titleEn} - ${taught.length} lessons taught so far`);
        taught.push(`${lesson.titleAr} (${lesson.titleEn})`);
        continue;
      }

      const budget = aiBudgetSnapshot();
      if (budget.requests > 850) {
        console.log(`[curriculum] stopping at ${budget.requests} requests today; run again tomorrow to continue`);
        writeGenerated(level, [...byOrder.values()].sort((a, b) => a.order - b.order));
        return;
      }

      try {
        const payload = await chatJSON<unknown>(
          [
            systemMessage(
              CURRICULUM_LESSON_AGENT(level, lesson.order, lesson.titleAr, lesson.titleEn, lesson.focus, taught),
            ),
            userMessage('اكتب الدرس الآن بالشكل المطلوب.'),
          ],
          { temperature: 0.6, jsonReminder: JSON_ONLY_REMINDER, interactive: false, maxTokens: 900 },
        );
        const parsed = answerSchema.parse(payload);
        byOrder.set(lesson.order, {
          order: lesson.order,
          titleAr: lesson.titleAr,
          titleEn: lesson.titleEn,
          focus: lesson.focus,
          contentAr: parsed.content_ar,
          contentEn: parsed.content_en,
          taskPromptAr: parsed.task_prompt_ar,
          taskPromptEn: parsed.task_prompt_en,
          taskType: parsed.task_type,
          criteria: parsed.ai_grading_criteria,
        });
        writeGenerated(level, [...byOrder.values()].sort((a, b) => a.order - b.order));
        made += 1;
        console.log(`[curriculum] ${level} #${lesson.order} ${lesson.titleEn} written`);
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        console.warn(`[curriculum] ${level} #${lesson.order} failed: ${reason}`);
        writeGenerated(level, [...byOrder.values()].sort((a, b) => a.order - b.order));
        failures += 1;
        if (failures >= 3) {
          console.log('[curriculum] stopping after three failures in a row; run again to continue');
          return;
        }
        continue;
      }
      taught.push(`${lesson.titleAr} (${lesson.titleEn})`);
      failures = 0;
    }
  }

  console.log(`[curriculum] done: ${made} generated, ${reused} reused from the hand-written curriculum`);
}

main()
  .then(async () => {
    await closePool();
  })
  .catch(async (error) => {
    console.error('[curriculum] failed', error);
    await closePool();
    process.exit(1);
  });
