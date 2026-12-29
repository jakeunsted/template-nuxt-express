import type { User } from '@app/shared';

/** Who is signed in, or null. */
export default defineEventHandler(async (event): Promise<{ user: User | null }> => {
  const accessToken = getCookie(event, ACCESS_COOKIE);
  if (!accessToken) return { user: null };

  const { apiUrl } = useRuntimeConfig(event);
  const user = await $fetch<User>('/auth/me', {
    baseURL: apiUrl,
    headers: { authorization: `Bearer ${accessToken}` },
  }).catch(() => null);
  return { user };
});
