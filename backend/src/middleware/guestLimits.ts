import { Request } from 'express';
import { AppError } from '../utils/http';

/**
 * A guest account costs one tap and no email, so it must not be able to spend the
 * whole day's free AI allowance. Guests get a short taste of every AI surface and
 * then a clear message telling them to make an account; learners with accounts are
 * never touched by any of this.
 */
export const GUEST_AI_TURNS = 20;
export const GUEST_PLACEMENT_ATTEMPTS = 2;

const aiTurnsByUser = new Map<string, number>();
const guestsByIp = new Map<string, { count: number; windowStart: number }>();
let guestWindowStart = Date.now();
let guestsThisWindow = 0;

const HOUR = 60 * 60 * 1000;
const GUESTS_PER_IP_PER_HOUR = 1;
const GUESTS_PER_HOUR_TOTAL = 20;

export const GUEST_AI_LIMIT_MESSAGE =
  'جربت التطبيق كضيف كفاية. اعمل حساب مجاني عشان تكمّل من غير حدود، وتقدمك يتحفظ.';
export const GUEST_RATE_LIMIT_MESSAGE =
  'فيه محاولات تجربة كتير من الشبكة دي دلوقتي. اعمل حساب مجاني، أو جرب تاني بعد شوية.';

function clientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  const first = (raw ?? '').split(',')[0].trim();
  return first || req.ip || req.socket.remoteAddress || 'unknown';
}

/** Counts one AI turn for a guest and refuses once the allowance is spent. */
export function countGuestAiTurn(req: Request): void {
  const user = req.user;
  if (!user || !user.email.toLowerCase().endsWith('@guest.local')) return;
  const used = (aiTurnsByUser.get(user.id) ?? 0) + 1;
  aiTurnsByUser.set(user.id, used);
  if (used > GUEST_AI_TURNS) throw new AppError(GUEST_AI_LIMIT_MESSAGE, 429);
}

/** Express middleware form, for the routers that call the AI on every request. */
export function guestAiLimit(req: Request, _res: unknown, next: (error?: unknown) => void): void {
  try {
    countGuestAiTurn(req);
    next();
  } catch (error) {
    next(error);
  }
}

/** One guest account per address per hour, and a hard ceiling on all of them together. */
export function guardGuestCreation(req: Request): void {
  const now = Date.now();
  if (now - guestWindowStart > HOUR) {
    guestWindowStart = now;
    guestsThisWindow = 0;
  }
  if (guestsThisWindow >= GUESTS_PER_HOUR_TOTAL) throw new AppError(GUEST_RATE_LIMIT_MESSAGE, 429);

  const ip = clientIp(req);
  const entry = guestsByIp.get(ip);
  if (entry && now - entry.windowStart < HOUR && entry.count >= GUESTS_PER_IP_PER_HOUR) {
    throw new AppError(GUEST_RATE_LIMIT_MESSAGE, 429);
  }
  if (!entry || now - entry.windowStart >= HOUR) guestsByIp.set(ip, { count: 1, windowStart: now });
  else entry.count += 1;
  guestsThisWindow += 1;

  // Keep the map from growing without limit.
  if (guestsByIp.size > 5000) {
    for (const [key, value] of guestsByIp) if (now - value.windowStart > HOUR) guestsByIp.delete(key);
  }
}

export function guestAiTurnsUsed(userId: string): number {
  return aiTurnsByUser.get(userId) ?? 0;
}
