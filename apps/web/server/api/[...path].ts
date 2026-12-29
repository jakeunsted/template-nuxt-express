/**
 * Everything under /api without its own file goes to the Express API, with the signed-in
 * person's access token attached. New API routes work here without any extra code.
 */
export default defineEventHandler(async (event) => {
  const target = proxyTarget(event.path.slice('/api'.length), useRuntimeConfig(event).apiUrl);
  const accessToken = getCookie(event, ACCESS_COOKIE);

  return proxyRequest(event, target, {
    streamRequest: true,
    // Never follow a redirect with the token attached.
    fetchOptions: { redirect: 'manual' },
    headers: {
      cookie: '',
      authorization: accessToken ? `Bearer ${accessToken}` : '',
    },
    onResponse(proxyEvent, response) {
      // The API no longer accepts this token. Drop it so the next request asks for a new one.
      if (response.status === 401) deleteCookie(proxyEvent, ACCESS_COOKIE, { path: '/' });
    },
  });
});
