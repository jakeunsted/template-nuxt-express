import type { User } from '@app/shared';

/** Who is signed in, or null. */
export default defineEventHandler(async (event): Promise<{ user: User | null }> => {
  const token = getCookie(event, ACCESS_COOKIE);
  if (!token) return { user: null };
  return { user: await callApi<User>(event, '/auth/me', { token }).catch(() => null) };
});
