import fs from 'fs';
import path from 'path';

interface PlanLesson {
  order: number;
  titleAr: string;
  titleEn: string;
  focus: string;
}

function load(): Record<string, PlanLesson[]> {
  const candidates = [
    path.resolve(__dirname, 'plan.json'),
    path.resolve(process.cwd(), 'src/data/curriculum/plan.json'),
  ];
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        return JSON.parse(fs.readFileSync(candidate, 'utf8')) as Record<string, PlanLesson[]>;
      }
    } catch {
      // try the next location
    }
  }
  return {};
}

export const PLAN: Record<string, PlanLesson[]> = load();
