import type { ApiError } from '@app/shared';
import { rateLimit } from 'express-rate-limit';
import { env } from '../env.ts';

// ponytail: counts live in memory, so each API instance has its own. Add a shared store
// (rate-limit-redis) once you run more than one.
const limiter = (limit: number) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: () => env.NODE_ENV === 'test',
    message: { message: 'Too many requests. Try again in a few minutes.' } satisfies ApiError,
  });

export const apiLimiter = limiter(1000);
/** Login and registration, where guessing is the threat. */
export const credentialsLimiter = limiter(20);
