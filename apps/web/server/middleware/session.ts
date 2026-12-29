import type { AuthResponse } from '@app/shared';
import { IncomingMessage } from 'node:http';

export default defineEventHandler(async (event) => {
  const { siteUrl, trustProxy } = useRuntimeConfig(event);

  // Replace whatever the visitor claimed with the address we trust, for the API's rate limits.
  // Calls Nuxt makes to itself while rendering are not real requests and already carry it.
  if (event.node.req instanceof IncomingMessage) {
    event.node.req.headers['x-forwarded-for'] = clientIp(event, Number(trustProxy));
  }

  if (event.path.startsWith('/_nuxt/')) return;

  if (isCrossSiteWrite(event, siteUrl)) {
    throw createError({ status: 403, message: 'Cross-site request refused' });
  }

  // A shared cache must never keep a page made for one person.
  if (getCookie(event, REFRESH_COOKIE) || getCookie(event, ACCESS_COOKIE)) {
    setResponseHeader(event, 'Cache-Control', 'private, no-store');
  }

  await renewSession(event, (refreshToken) =>
    callApi<AuthResponse>(event, '/auth/refresh', { body: { refreshToken } }),
  );
});
