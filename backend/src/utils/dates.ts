/** Returns the UTC calendar date as YYYY-MM-DD. */
export function todayUtc(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/** Whole days between two YYYY-MM-DD dates (b - a). */
export function daysBetween(a: string, b: string): number {
  const first = Date.parse(`${a}T00:00:00Z`);
  const second = Date.parse(`${b}T00:00:00Z`);
  return Math.round((second - first) / 86_400_000);
}

/**
 * Streak rule: same day keeps the streak, the next day extends it,
 * any bigger gap restarts it at 1.
 */
export function nextStreak(
  lastActive: string | null,
  currentStreak: number,
  today: string = todayUtc(),
): { streakDays: number; lastActive: string } {
  if (!lastActive) return { streakDays: 1, lastActive: today };
  const gap = daysBetween(lastActive, today);
  if (gap <= 0) return { streakDays: Math.max(currentStreak, 1), lastActive: today };
  if (gap === 1) return { streakDays: currentStreak + 1, lastActive: today };
  return { streakDays: 1, lastActive: today };
}
