import type { AuthResponse, User } from '@app/shared';

export default defineEventHandler(async (event): Promise<User> => {
  const session = await callApi<AuthResponse>(event, '/auth/register', { body: await readSmallBody(event) });
  startSession(event, session);
  return session.user;
});
