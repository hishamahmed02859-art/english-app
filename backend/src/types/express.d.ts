import type { UserRow } from './models';

declare global {
  namespace Express {
    interface Request {
      user?: UserRow;
    }
  }
}

export {};
