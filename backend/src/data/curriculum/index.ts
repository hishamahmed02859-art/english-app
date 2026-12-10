import fs from 'fs';
import path from 'path';
import { a0 } from './a0';
import { a1 } from './a1';
import { a2 } from './a2';
import { b1 } from './b1';
import { b2 } from './b2';
import { c1 } from './c1';
import { c2 } from './c2';
import type { CefrLevel } from '../../types/models';
import type { SeedLesson, SeedLevel } from './types';

const BASE: SeedLevel[] = [a0, a1, a2, b1, b2, c1, c2];

interface PlanLesson {
  order: number;
  titleAr: string;
  titleEn: string;
  focus: string;
}

interface GeneratedLesson extends PlanLesson {
  contentAr: string;
  contentEn: string;
  taskPromptAr: string;
  taskPromptEn: string;
  taskType: 'writing' | 'speaking' | 'reading' | 'listening' | 'quiz';
  criteria: string;
}

const planPath = path.resolve(__dirname, 'plan.json');
const generatedDir = path.resolve(__dirname, 'generated');

/**
 * The long track is generated level by level by `npm run generate-curriculum`.
 * A level switches over only when its whole plan is written, so the app never shows
 * a half-built level; until then the hand-written lessons for that level are used.
 */
function longTrackFor(code: CefrLevel, plan: Record<string, PlanLesson[]>): SeedLesson[] | null {
  const planned = plan[code];
  if (!planned || planned.length === 0) return null;
  const file = path.join(generatedDir, `${code}.json`);
  if (!fs.existsSync(file)) return null;

  const written = JSON.parse(fs.readFileSync(file, 'utf8')) as GeneratedLesson[];
  if (written.length < planned.length) return null;

  return [...written]
    .sort((left, right) => left.order - right.order)
    .map((lesson) => ({
      titleAr: lesson.titleAr,
      titleEn: lesson.titleEn,
      contentAr: lesson.contentAr,
      contentEn: lesson.contentEn,
      task: {
        type: lesson.taskType,
        promptAr: lesson.taskPromptAr,
        promptEn: lesson.taskPromptEn,
        correctAnswer: null,
        criteria: lesson.criteria,
      },
    }));
}

function buildCurriculum(): SeedLevel[] {
  let plan: Record<string, PlanLesson[]> = {};
  try {
    if (fs.existsSync(planPath)) {
      plan = JSON.parse(fs.readFileSync(planPath, 'utf8')) as Record<string, PlanLesson[]>;
    }
  } catch {
    plan = {};
  }

  return BASE.map((level) => {
    const longTrack = longTrackFor(level.code, plan);
    return longTrack ? { ...level, lessons: longTrack } : level;
  });
}

export const CURRICULUM: SeedLevel[] = buildCurriculum();

export const TOTAL_SEED_LESSONS = CURRICULUM.reduce((sum, level) => sum + level.lessons.length, 0);
