import express from 'express';
import request from 'supertest';
import { expect, it, vi } from 'vitest';

// The real limits are off in tests, so load this module as if in production.
vi.mock('../src/env.ts', () => ({ env: { NODE_ENV: 'production' } }));
const { accountLimiters } = await import('../src/middleware/rateLimit.ts');

const app = express();
app.set('trust proxy', 1);
app.use(express.json());
app.post('/login', ...accountLimiters, (req, res) => {
  res.sendStatus(req.body.password === 'right' ? 200 : 401);
});

const login = async (ip: string, email: string, password = 'wrong') =>
  (await request(app).post('/login').set('X-Forwarded-For', ip).send({ email, password })).status;

it('slows guesses spread over many addresses without locking the owner out', async () => {
  for (let i = 0; i < 50; i += 1) expect(await login(`10.0.0.${i}`, 'ada@example.com')).toBe(401);

  // Changing the case does not make it a different account.
  const more = [];
  for (let i = 0; i < 5; i += 1) more.push(await login('10.1.0.1', ' ADA@example.com'));
  expect(more).toEqual([401, 401, 401, 429, 429]);

  expect(await login('10.2.0.1', 'ada@example.com', 'right')).toBe(200);
  expect(await login('10.1.0.1', 'bob@example.com')).toBe(401);
});
