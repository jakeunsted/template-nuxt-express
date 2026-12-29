import type { ApiError } from '@app/shared';
import { loginSchema } from '@app/shared';
import type { Request } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import type { Options } from 'express-rate-limit';
import { env } from '../env.ts';

// ponytail: counts live in memory, so each API instance has its own. Add a shared store
// (rate-limit-redis) once you run more than one.
const limiter = (limit: number, options: Partial<Options> = {}) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: () => env.NODE_ENV === 'test',
    message: { message: 'Too many requests. Try again in a few minutes.' } satisfies ApiError,
    ...options,
  });

export const apiLimiter = limiter(1000);
/** Login and registration, where guessing is the threat. */
export const credentialsLimiter = limiter(20);

const accountOf = (req: Request): string => loginSchema.shape.email.safeParse(req.body?.email).data ?? '';
const underAttack = new WeakSet<Request>();

/**
 * Slows down guesses at one account that are spread over many addresses. After 50 failures,
 * each address gets 3 tries at that account instead of 20. The account is never locked,
 * because that would let anyone shut its owner out.
 */
export const accountLimiters = [
  limiter(50, {
    keyGenerator: accountOf,
    skipSuccessfulRequests: true,
    standardHeaders: false,
    handler: (req, _res, next) => {
      underAttack.add(req);
      next();
    },
  }),
  limiter(3, {
    keyGenerator: (req) => `${ipKeyGenerator(req.ip ?? '')} ${accountOf(req)}`,
    skipSuccessfulRequests: true,
    standardHeaders: false,
    skip: (req) => !underAttack.has(req),
  }),
];
