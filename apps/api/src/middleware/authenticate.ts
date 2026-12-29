import type { RequestHandler } from 'express';
import { HttpError } from '../lib/httpError.ts';
import type { User } from '../models/user.ts';
import { userFromAccessToken } from '../services/auth.service.ts';

declare global {
  namespace Express {
    interface Locals {
      /** Set by `authenticate`. Only read it on routes mounted behind that middleware. */
      user: User;
    }
  }
}

export const authenticate: RequestHandler = async (req, res, next) => {
  const [scheme, token] = req.headers.authorization?.split(' ') ?? [];
  const user = scheme === 'Bearer' && token ? await userFromAccessToken(token) : null;
  if (!user) throw new HttpError(401, 'Sign in to continue');
  res.locals.user = user;
  next();
};
