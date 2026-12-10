import { NextFunction, Request, Response } from 'express';
import { adminEmails } from '../config/env';
import { AppError } from '../utils/http';

/** The owner's gate. Any account whose email is listed in ADMIN_EMAILS counts as admin. */
export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalised = email.trim().toLowerCase();
  return adminEmails.includes(normalised);
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user || !isAdminEmail(req.user.email)) {
    next(new AppError('This area is for the app owner only', 403));
    return;
  }
  next();
}
