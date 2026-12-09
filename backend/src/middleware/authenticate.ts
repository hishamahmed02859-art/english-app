import { NextFunction, Request, Response } from 'express';
import { query } from '../config/db';
import { UserRow } from '../types/models';
import { AppError, asyncHandler } from '../utils/http';
import { verifyToken } from '../utils/jwt';

export const authenticate = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    const header = req.headers.authorization ?? '';
    const [scheme, token] = header.split(' ');
    if (!scheme || scheme.toLowerCase() !== 'bearer' || !token) {
      throw new AppError('Authentication required', 401);
    }
    const userId = verifyToken(token);
    const { rows } = await query<UserRow>('SELECT * FROM users WHERE id = $1', [userId]);
    const user = rows[0];
    if (!user) throw new AppError('Account not found', 401);
    req.user = user;
    next();
  },
);
