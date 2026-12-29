import type { AuthResponse } from '@app/shared';
import request from 'supertest';
import { afterAll, beforeEach } from 'vitest';
import { app } from '../src/app.ts';
import { sequelize } from '../src/db/sequelize.ts';

export const api = request(app);
export const password = 'correct horse battery';

/** Call once at the top of each test file. */
export function useDatabase(): void {
  beforeEach(async () => {
    await sequelize.query('TRUNCATE users CASCADE');
  });
  afterAll(async () => {
    await sequelize.close();
  });
}

export async function registerUser(email = 'ada@example.com'): Promise<AuthResponse> {
  const response = await api.post('/auth/register').send({ name: 'Ada', email, password }).expect(201);
  return response.body;
}
