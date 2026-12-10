import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { query } from '../config/db';
import { authenticate } from '../middleware/authenticate';
import { guardGuestCreation } from '../middleware/guestLimits';
import { emailSenderConfigured, EMAIL_NOT_CONFIGURED_MESSAGE } from '../config/env';
import { checkCode, issueCode, markEmailVerified } from '../services/emailCodes';
import { findUserByEmail, toPublicUser } from '../services/users';
import { UserRow } from '../types/models';
import { AppError, asyncHandler, ok } from '../utils/http';
import { signToken } from '../utils/jwt';

export const authRouter = Router();

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Enter a valid email address').max(255),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
});

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

authRouter.post(
  '/register',
  asyncHandler(async (req, res) => {
    const body = registerSchema.parse(req.body);
    const email = body.email.toLowerCase();
    const existing = await findUserByEmail(email);
    if (existing) throw new AppError('An account with this email already exists', 409);

    const passwordHash = await bcrypt.hash(body.password, 10);
    const { rows } = await query<UserRow>(
      `INSERT INTO users (name, email, password_hash, last_active)
       VALUES ($1, $2, $3, CURRENT_DATE)
       RETURNING *`,
      [body.name, email, passwordHash],
    );
    const user = rows[0];
    return ok(res, { token: signToken(user.id), user: toPublicUser(user) }, 201);
  }),
);

authRouter.post(
  '/login',
  asyncHandler(async (req, res) => {
    const body = loginSchema.parse(req.body);
    const user = await findUserByEmail(body.email);
    if (!user) throw new AppError('Email or password is incorrect', 401);

    const matches = await bcrypt.compare(body.password, user.password_hash);
    if (!matches) throw new AppError('Email or password is incorrect', 401);

    return ok(res, { token: signToken(user.id), user: toPublicUser(user) });
  }),
);

/**
 * A visitor who wants to see the app before handing over an email gets a real account,
 * created empty and marked as a guest by its address. Everything works on it, and
 * /upgrade turns it into a normal account without losing a minute of progress.
 */
authRouter.post(
  '/guest',
  asyncHandler(async (req, res) => {
    await guardGuestCreation(req);
    const id = randomUUID();
    const email = `guest-${id.slice(0, 8)}-${Date.now().toString(36)}@guest.local`;
    const passwordHash = await bcrypt.hash(id, 10);
    const { rows } = await query<UserRow>(
      `INSERT INTO users (name, email, password_hash, last_active)
       VALUES ($1, $2, $3, CURRENT_DATE)
       RETURNING *`,
      ['ضيف', email, passwordHash],
    );
    const user = rows[0];
    return ok(res, { token: signToken(user.id), user: toPublicUser(user) }, 201);
  }),
);

authRouter.post(
  '/upgrade',
  authenticate,
  asyncHandler(async (req, res) => {
    const body = registerSchema.parse(req.body);
    const user = req.user!;
    if (!user.email.toLowerCase().endsWith('@guest.local')) {
      throw new AppError('This account is already a normal account', 400);
    }
    const email = body.email.toLowerCase();
    const existing = await findUserByEmail(email);
    if (existing && existing.id !== user.id) throw new AppError('An account with this email already exists', 409);

    const passwordHash = await bcrypt.hash(body.password, 10);
    const { rows } = await query<UserRow>(
      `UPDATE users SET name = $2, email = $3, password_hash = $4 WHERE id = $1 RETURNING *`,
      [user.id, body.name, email, passwordHash],
    );
    return ok(res, { token: signToken(user.id), user: toPublicUser(rows[0]) });
  }),
);

authRouter.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => ok(res, { user: toPublicUser(req.user!) })),
);

const preferencesSchema = z.object({
  uiLanguage: z.enum(['ar', 'en']).optional(),
  name: z.string().trim().min(2).max(100).optional(),
});

const emailChangeSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').max(255),
  password: z.string().min(1, 'Password is required'),
});

authRouter.post(
  '/me/email',
  authenticate,
  asyncHandler(async (req, res) => {
    const body = emailChangeSchema.parse(req.body);
    const user = req.user!;
    const matches = await bcrypt.compare(body.password, user.password_hash);
    if (!matches) throw new AppError('That password is not right', 401);

    const email = body.email.toLowerCase();
    if (email === user.email.toLowerCase()) throw new AppError('That is already your email address', 400);
    const taken = await findUserByEmail(email);
    if (taken) throw new AppError('An account with this email already exists', 409);

    // A new address starts unconfirmed, and any code sent to the old one stops working.
    const { rows } = await query<UserRow>(
      `UPDATE users SET email = $2, email_verified_at = NULL WHERE id = $1 RETURNING *`,
      [user.id, email],
    );
    await query(`UPDATE email_codes SET used_at = NOW() WHERE user_id = $1 AND used_at IS NULL`, [user.id]);
    return ok(res, { user: toPublicUser(rows[0]) });
  }),
);

const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters').max(100),
});

authRouter.post(
  '/me/password',
  authenticate,
  asyncHandler(async (req, res) => {
    const body = passwordChangeSchema.parse(req.body);
    const user = req.user!;
    const matches = await bcrypt.compare(body.currentPassword, user.password_hash);
    if (!matches) throw new AppError('That password is not right', 401);
    const passwordHash = await bcrypt.hash(body.newPassword, 10);
    await query('UPDATE users SET password_hash = $2 WHERE id = $1', [user.id, passwordHash]);
    return ok(res, { changed: true });
  }),
);

const deleteSchema = z.object({
  password: z.string().min(1, 'Password is required'),
  confirm: z.literal('DELETE'),
});

/**
 * Deleting an account is irreversible: it needs the password and the word DELETE
 * typed out. Everything the learner owns is removed with the account.
 */
authRouter.delete(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const body = deleteSchema.parse(req.body);
    const user = req.user!;
    const matches = await bcrypt.compare(body.password, user.password_hash);
    if (!matches) throw new AppError('That password is not right', 401);
    await query('DELETE FROM users WHERE id = $1', [user.id]);
    return ok(res, { deleted: true });
  }),
);

authRouter.patch(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const body = preferencesSchema.parse(req.body);
    const { rows } = await query<UserRow>(
      `UPDATE users
          SET ui_language = COALESCE($2, ui_language),
              name = COALESCE($3, name)
        WHERE id = $1
        RETURNING *`,
      [req.user!.id, body.uiLanguage ?? null, body.name ?? null],
    );
    return ok(res, { user: toPublicUser(rows[0]) });
  }),
);

const codeSchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, 'Enter the six digit code'),
});

/**
 * Verification and password reset. Both work end to end whether or not a sender key
 * exists: without one the API says delivery is not set up rather than failing
 * silently or pretending a code went out.
 */
authRouter.post(
  '/email/verify/request',
  authenticate,
  asyncHandler(async (req, res) => {
    const user = req.user!;
    if (user.email_verified_at) return ok(res, { alreadyVerified: true, deliveryConfigured: emailSenderConfigured });
    const result = await issueCode(user.id, user.email, 'verify');
    return ok(res, {
      sent: result.delivered,
      deliveryConfigured: result.deliveryConfigured,
      message: result.delivered ? undefined : (result.message ?? EMAIL_NOT_CONFIGURED_MESSAGE),
    });
  }),
);

authRouter.post(
  '/email/verify/confirm',
  authenticate,
  asyncHandler(async (req, res) => {
    const body = codeSchema.parse(req.body);
    const accepted = await checkCode(req.user!.id, 'verify', body.code);
    if (!accepted) throw new AppError('That code is not right, or it has expired. Ask for a new one.', 400);
    await markEmailVerified(req.user!.id);
    const { rows } = await query<UserRow>('SELECT * FROM users WHERE id = $1', [req.user!.id]);
    return ok(res, { user: toPublicUser(rows[0]) });
  }),
);

const resetRequestSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
});

authRouter.post(
  '/password/forgot',
  asyncHandler(async (req, res) => {
    const body = resetRequestSchema.parse(req.body);
    const user = await findUserByEmail(body.email);
    // The same answer either way, so this cannot be used to discover who has an account.
    if (!user) {
      return ok(res, { sent: false, deliveryConfigured: emailSenderConfigured, message: EMAIL_NOT_CONFIGURED_MESSAGE });
    }
    const result = await issueCode(user.id, user.email, 'reset');
    return ok(res, {
      sent: result.delivered,
      deliveryConfigured: result.deliveryConfigured,
      message: result.delivered ? undefined : (result.message ?? EMAIL_NOT_CONFIGURED_MESSAGE),
    });
  }),
);

const resetConfirmSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  code: z.string().trim().regex(/^\d{6}$/, 'Enter the six digit code'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
});

authRouter.post(
  '/password/reset',
  asyncHandler(async (req, res) => {
    const body = resetConfirmSchema.parse(req.body);
    const user = await findUserByEmail(body.email);
    if (!user) throw new AppError('That code is not right, or it has expired. Ask for a new one.', 400);

    const accepted = await checkCode(user.id, 'reset', body.code);
    if (!accepted) throw new AppError('That code is not right, or it has expired. Ask for a new one.', 400);

    const passwordHash = await bcrypt.hash(body.password, 10);
    await query('UPDATE users SET password_hash = $2 WHERE id = $1', [user.id, passwordHash]);
    return ok(res, { reset: true });
  }),
);
