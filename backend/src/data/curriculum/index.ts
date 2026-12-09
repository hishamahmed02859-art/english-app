import { a1 } from './a1';
import { a2 } from './a2';
import { b1 } from './b1';
import { b2 } from './b2';
import { c1 } from './c1';
import { c2 } from './c2';
import type { SeedLevel } from './types';

export const CURRICULUM: SeedLevel[] = [a1, a2, b1, b2, c1, c2];

export const TOTAL_SEED_LESSONS = CURRICULUM.reduce((sum, level) => sum + level.lessons.length, 0);
