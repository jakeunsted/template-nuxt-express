export default defineEventHandler(async (event) => {
  const refreshToken = getCookie(event, REFRESH_COOKIE);
  endSession(event);
  if (refreshToken) await callApi(event, '/auth/logout', { body: { refreshToken } });
  return sendNoContent(event);
});
