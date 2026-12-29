import type { AuthResponse } from '@app/shared';

export default defineEventHandler(async (event) => {
  if (event.path.startsWith('/_nuxt/')) return;

  if (isCrossSiteWrite(event, useRuntimeConfig(event).siteUrl)) {
    throw createError({ status: 403, message: 'Cross-site request refused' });
  }

  await renewSession(event, (refreshToken) =>
    callApi<AuthResponse>(event, '/auth/refresh', { refreshToken }),
  );
});
