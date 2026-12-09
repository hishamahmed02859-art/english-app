import rateLimit from 'express-rate-limit';
import { Request } from 'express';
import { fail } from '../utils/http';

/** 20 AI requests per minute per signed-in user. */
export const aiRateLimit = rateLimit({
  windowMs: 60_000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req: Request) => req.user?.id ?? req.ip ?? 'anonymous',
  handler: (_req, res) => {
    fail(
      res,
      'وصلت للحد السريع في استخدام الذكاء الاصطناعي. خد نفسك دقيقة وجرب تاني، وشغلك كله محفوظ.\n' +
        "You're moving fast - give it a minute and try again. Everything you did is saved.",
      429,
    );
  },
});
