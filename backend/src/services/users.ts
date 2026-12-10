import { query } from '../config/db';
import { isAdminEmail } from '../middleware/admin';
import { PublicUser, UserRow } from '../types/models';

export function toPublicUser(row: UserRow): PublicUser {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    uiLanguage: row.ui_language,
    currentLevel: row.current_level,
    placementDone: row.placement_done,
    xp: row.xp,
    streakDays: row.streak_days,
    lastActive: row.last_active,
    emailVerified: Boolean(row.email_verified_at),
    createdAt: new Date(row.created_at).toISOString(),
    isAdmin: isAdminEmail(row.email),
    // A guest account is one the app created for a visitor who has not registered yet.
    isGuest: row.email.toLowerCase().endsWith('@guest.local'),
  };
}

export async function findUserById(id: string): Promise<UserRow | null> {
  const { rows } = await query<UserRow>('SELECT * FROM users WHERE id = $1', [id]);
  return rows[0] ?? null;
}

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  const { rows } = await query<UserRow>('SELECT * FROM users WHERE lower(email) = lower($1)', [email]);
  return rows[0] ?? null;
}
