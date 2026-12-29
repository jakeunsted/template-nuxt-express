import { loginSchema, refreshSchema, registerSchema } from '@app/shared';
import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.ts';
import { accountLimiters, credentialsLimiter } from '../middleware/rateLimit.ts';
import { toPublicUser } from '../models/user.ts';
import * as auth from '../services/auth.service.ts';

export const authRoutes = Router();

authRoutes.post('/register', credentialsLimiter, async (req, res) => {
  res.status(201).json(await auth.register(registerSchema.parse(req.body)));
});

authRoutes.post('/login', credentialsLimiter, ...accountLimiters, async (req, res) => {
  res.json(await auth.login(loginSchema.parse(req.body)));
});

authRoutes.post('/refresh', async (req, res) => {
  res.json(await auth.refresh(refreshSchema.parse(req.body).refreshToken));
});

authRoutes.post('/logout', async (req, res) => {
  await auth.logout(refreshSchema.parse(req.body).refreshToken);
  res.sendStatus(204);
});

authRoutes.get('/me', authenticate, (_req, res) => {
  res.json(toPublicUser(res.locals.user));
});
