import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { isConnectivityError } from '../config/db';
import { AppError, fail } from '../utils/http';

export function notFoundHandler(req: Request, res: Response): void {
  fail(res, `Route not found: ${req.method} ${req.originalUrl}`, 404);
}

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (error instanceof AppError) {
    fail(res, error.message, error.status);
    return;
  }
  if (error instanceof ZodError) {
    const message = error.issues
      .map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`)
      .join('; ');
    fail(res, message, 400);
    return;
  }
  console.error('[error]', error);
  if (isConnectivityError(error)) {
    fail(res, 'The app is waking up. Please try again in a few seconds.', 503);
    return;
  }
  fail(res, 'Something went wrong on our side. Please try again.', 500);
}
