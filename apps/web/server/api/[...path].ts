function safeDecode(path: string): string {
  try {
    return decodeURIComponent(path);
  } catch {
    throw createError({ status: 400, message: 'Malformed address' });
  }
}

/**
 * Everything under /api without its own file goes to the Express API, with the signed-in
 * person's access token attached. New API routes work here without any extra code.
 */
export default defineEventHandler(async (event) => {
  const path = event.path.slice('/api'.length);

  // Session endpoints return raw tokens, which must not reach the browser.
  if (safeDecode(path).toLowerCase().startsWith('/auth')) {
    throw createError({ status: 404, message: 'Not found' });
  }

  const { apiUrl, trustProxy } = useRuntimeConfig(event);
  const accessToken = getCookie(event, ACCESS_COOKIE);

  return proxyRequest(event, new URL(path, apiUrl).href, {
    streamRequest: true,
    headers: {
      cookie: '',
      authorization: accessToken ? `Bearer ${accessToken}` : '',
      'x-forwarded-for': clientIp(event, Number(trustProxy)),
    },
    onResponse(proxyEvent, response) {
      // The API no longer accepts this token. Drop it so the next request asks for a new one.
      if (response.status === 401) deleteCookie(proxyEvent, ACCESS_COOKIE, { path: '/' });
    },
  });
});
