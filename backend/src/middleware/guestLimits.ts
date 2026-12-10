import { Request } from 'express';
import { query } from '../config/db';
import { AppError } from '../utils/http';

/**
 * A guest account costs one tap and no email, so it must not be able to spend the
 * whole day's free AI allowance. Guests get a short taste of every AI surface and
 * then a clear message telling them to make an account; learners with accounts are
 * never touched by any of this.
 *
 * The counters live in the database on purpose. The API runs on a free instance that
 * sleeps when nobody uses it, so anything kept in memory would hand a guest a fresh
 * allowance every time he came back after a quiet spell.
 */
export const GUEST_AI_TURNS = 20;
export const GUEST_PLACEMENT_ATTEMPTS = 2;
export const GUESTS_PER_IP_PER_HOUR = 1;
export const GUESTS_PER_HOUR_TOTAL = 20;

export const GUEST_AI_LIMIT_MESSAGE =
  'جربت التطبيق كضيف كفاية. اعمل حساب مجاني عشان تكمّل من غير حدود، وتقدمك يتحفظ.';
export const GUEST_RATE_LIMIT_MESSAGE =
  'فيه محاولات تجربة كتير من الشبكة دي دلوقتي. اعمل حساب مجاني، أو جرب تاني بعد شوية.';
export const GUEST_PLACEMENT_LIMIT_MESSAGE =
  'جربت اختبار المستوى كضيف. اعمل حساب مجاني عشان تعيده وتحفظ نتيجتك.';

function isGuest(email: string): boolean {
  return email.toLowerCase().endsWith('@guest.local');
}

function clientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  const first = (raw ?? '').split(',')[0].trim();
  return first || req.ip || req.socket.remoteAddress || 'unknown';
}

/**
 * A broken counter must never become a wall for somebody trying the app, so every
 * failure here is logged and the request is allowed through. Being briefly generous
 * is the right way to fail.
 */
function failOpen(where: string, error: unknown): void {
  const reason = error instanceof Error ? error.message : String(error);
  console.warn(`[guestLimits] ${where} failed, letting the request through (${reason})`);
}

/** Counts one AI turn for a guest, in the database, and refuses past the allowance. */
export async function countGuestAiTurn(req: Request): Promise<void> {
  const user = req.user;
  if (!user || !isGuest(user.email)) return;
  try {
    const { rows } = await query<{ ai_turns: number }>(
      `INSERT INTO guest_usage (user_id, ai_turns) VALUES ($1, 1)
       ON CONFLICT (user_id) DO UPDATE SET ai_turns = guest_usage.ai_turns + 1, updated_at = NOW()
       RETURNING ai_turns`,
      [user.id],
    );
    if ((rows[0]?.ai_turns ?? 0) > GUEST_AI_TURNS) throw new AppError(GUEST_AI_LIMIT_MESSAGE, 429);
  } catch (error) {
    if (error instanceof AppError) throw error;
    failOpen('counting an AI turn', error);
  }
}

/** Counts one placement attempt for a guest and refuses past the ceiling. */
export async function countGuestPlacementAttempt(userId: string, email: string): Promise<void> {
  if (!isGuest(email)) return;
  try {
    const { rows } = await query<{ placement_attempts: number }>(
      `INSERT INTO guest_usage (user_id, placement_attempts) VALUES ($1, 1)
       ON CONFLICT (user_id) DO UPDATE SET placement_attempts = guest_usage.placement_attempts + 1, updated_at = NOW()
       RETURNING placement_attempts`,
      [userId],
    );
    if ((rows[0]?.placement_attempts ?? 0) > GUEST_PLACEMENT_ATTEMPTS) {
      throw new AppError(GUEST_PLACEMENT_LIMIT_MESSAGE, 429);
    }
  } catch (error) {
    if (error instanceof AppError) throw error;
    failOpen('counting a placement attempt', error);
  }
}

/** Express middleware form, for the routers that call the AI on every request. */
export function guestAiLimit(req: Request, _res: unknown, next: (error?: unknown) => void): void {
  countGuestAiTurn(req)
    .then(() => next())
    .catch((error) => next(error));
}

/** One guest account per address per hour, and a hard ceiling on all of them together. */
export async function guardGuestCreation(req: Request): Promise<void> {
  const ip = clientIp(req);
  try {
    await enforceGuestCreation(ip);
  } catch (error) {
    if (error instanceof AppError) throw error;
    failOpen('checking guest creation', error);
  }
}

async function enforceGuestCreation(ip: string): Promise<void> {
  const { rows } = await query<{ from_ip: number; total: number }>(
    `SELECT
       (SELECT count(*)::int FROM guest_signups WHERE ip = $1 AND created_at > NOW() - INTERVAL '1 hour') AS from_ip,
       (SELECT count(*)::int FROM guest_signups WHERE created_at > NOW() - INTERVAL '1 hour') AS total`,
    [ip],
  );
  const fromIp = rows[0]?.from_ip ?? 0;
  const total = rows[0]?.total ?? 0;
  if (fromIp >= GUESTS_PER_IP_PER_HOUR || total >= GUESTS_PER_HOUR_TOTAL) {
    throw new AppError(GUEST_RATE_LIMIT_MESSAGE, 429);
  }
  await query('INSERT INTO guest_signups (ip) VALUES ($1)', [ip]);
  // The table only ever needs the last hour; older rows are pruned on the way past.
  await query("DELETE FROM guest_signups WHERE created_at < NOW() - INTERVAL '2 days'");
}
