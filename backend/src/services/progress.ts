import { query } from '../config/db';
import { UserRow } from '../types/models';
import { nextStreak } from '../utils/dates';
import { AppError } from '../utils/http';

/**
 * Adds XP (when any) and advances the daily streak for the user.
 * Returns the refreshed user row.
 */
export async function touchActivity(userId: string, xpToAdd = 0): Promise<UserRow> {
  const current = await query<UserRow>('SELECT * FROM users WHERE id = $1', [userId]);
  const user = current.rows[0];
  if (!user) throw new AppError('Account not found', 404);

  const streak = nextStreak(user.last_active, user.streak_days);
  const updated = await query<UserRow>(
    `UPDATE users
        SET xp = xp + $2,
            streak_days = $3,
            last_active = $4
      WHERE id = $1
      RETURNING *`,
    [userId, xpToAdd, streak.streakDays, streak.lastActive],
  );
  return updated.rows[0];
}

export const XP_PER_LESSON = 50;
export const XP_PER_TASK = 20;
