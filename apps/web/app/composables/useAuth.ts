import type { LoginInput, RegisterInput, User } from '@app/shared';

/** Who is signed in, and the actions that change it. */
export function useAuth() {
  const user = useState<User | null>('user', () => null);

  return {
    user,
    async login(input: LoginInput) {
      user.value = await $fetch<User>('/api/auth/login', { method: 'POST', body: input });
    },
    async register(input: RegisterInput) {
      user.value = await $fetch<User>('/api/auth/register', { method: 'POST', body: input });
    },
    async logout() {
      await $fetch('/api/auth/logout', { method: 'POST' });
      user.value = null;
      clearNuxtData();
      await navigateTo('/login');
    },
  };
}
