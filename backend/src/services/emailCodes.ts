import bcrypt from 'bcryptjs';
import { query } from '../config/db';
import { sendEmail } from './emailSender';

export type CodeKind = 'verify' | 'reset';

const TTL_MINUTES: Record<CodeKind, number> = { verify: 15, reset: 30 };
const MAX_ATTEMPTS = 5;

function sixDigitCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

/**
 * Creates a fresh code for one purpose and sends it. Any earlier unused code of the
 * same kind is spent, so only the newest code works.
 */
export async function issueCode(
  userId: string,
  email: string,
  kind: CodeKind,
): Promise<{ delivered: boolean; deliveryConfigured: boolean; message?: string }> {
  const code = sixDigitCode();
  const codeHash = await bcrypt.hash(code, 10);

  await query(`UPDATE email_codes SET used_at = NOW() WHERE user_id = $1 AND kind = $2 AND used_at IS NULL`, [
    userId,
    kind,
  ]);
  await query(
    `INSERT INTO email_codes (user_id, kind, code_hash, expires_at)
     VALUES ($1, $2, $3, NOW() + ($4 || ' minutes')::interval)`,
    [userId, kind, codeHash, String(TTL_MINUTES[kind])],
  );

  const subject = kind === 'verify' ? 'تأكيد بريدك · Verify your email' : 'استعادة كلمة السر · Reset your password';
  const minutes = TTL_MINUTES[kind];
  const text =
    kind === 'verify'
      ? `كود تأكيد بريدك: ${code}\nصالح لمدة ${minutes} دقيقة.\n\nYour verification code: ${code}\nValid for ${minutes} minutes.`
      : `كود استعادة كلمة السر: ${code}\nصالح لمدة ${minutes} دقيقة. لو مش إنت اللي طلبت، تجاهل الرسالة.\n\nYour password reset code: ${code}\nValid for ${minutes} minutes. If this was not you, ignore this email.`;

  const result = await sendEmail(email, subject, text);
  return {
    delivered: result.sent,
    deliveryConfigured: result.deliveryConfigured,
    message: result.message,
  };
}

/**
 * Checks a code without spending it unless it is right. A wrong code costs one
 * attempt; a code that ran out of attempts, expired or was already used never
 * works, and the caller only ever learns "not accepted".
 */
export async function checkCode(userId: string, kind: CodeKind, code: string): Promise<boolean> {
  const rows = await query<{ id: number; code_hash: string; attempts: number }>(
    `SELECT id, code_hash, attempts
       FROM email_codes
      WHERE user_id = $1 AND kind = $2 AND used_at IS NULL AND expires_at > NOW()
      ORDER BY id DESC
      LIMIT 1`,
    [userId, kind],
  );
  const row = rows.rows[0];
  if (!row || row.attempts >= MAX_ATTEMPTS) return false;

  const matches = await bcrypt.compare(code.trim(), row.code_hash);
  if (!matches) {
    await query('UPDATE email_codes SET attempts = attempts + 1 WHERE id = $1', [row.id]);
    return false;
  }
  await query('UPDATE email_codes SET used_at = NOW() WHERE id = $1', [row.id]);
  return true;
}

export async function markEmailVerified(userId: string): Promise<void> {
  await query('UPDATE users SET email_verified_at = NOW() WHERE id = $1 AND email_verified_at IS NULL', [userId]);
}
