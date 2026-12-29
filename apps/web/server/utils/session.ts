import type { AuthResponse } from '@app/shared';
import type { H3Event } from 'h3';
import { deleteCookie, getCookie, getRequestHeader, parseCookies, setCookie } from 'h3';

// The browser only ever holds these two httpOnly cookies. Page scripts cannot read them.
export const ACCESS_COOKIE = 'access_token';
export const REFRESH_COOKIE = 'refresh_token';

/** Keep in step with REFRESH_TOKEN_TTL_DAYS in the API. */
const REFRESH_MAX_AGE = 28 * 24 * 60 * 60;
/** Drop the access cookie a little early so a token never expires on its way to the API. */
const EXPIRY_MARGIN = 15;

const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
} as const;

export function startSession(event: H3Event, session: AuthResponse): void {
  const accessMaxAge = Math.max(1, session.expiresIn - EXPIRY_MARGIN);
  setCookie(event, ACCESS_COOKIE, session.accessToken, { ...cookieOptions, maxAge: accessMaxAge });
  setCookie(event, REFRESH_COOKIE, session.refreshToken, { ...cookieOptions, maxAge: REFRESH_MAX_AGE });

  // The rest of this request, including API calls made while rendering, must see the new
  // tokens too, not the ones the browser sent.
  rewriteRequestCookies(event, {
    [ACCESS_COOKIE]: session.accessToken,
    [REFRESH_COOKIE]: session.refreshToken,
  });
}

export function endSession(event: H3Event): void {
  deleteCookie(event, ACCESS_COOKIE, cookieOptions);
  deleteCookie(event, REFRESH_COOKIE, cookieOptions);
  rewriteRequestCookies(event, { [ACCESS_COOKIE]: undefined, [REFRESH_COOKIE]: undefined });
}

function rewriteRequestCookies(event: H3Event, changes: Record<string, string | undefined>): void {
  event.node.req.headers.cookie = Object.entries({ ...parseCookies(event), ...changes })
    .filter(([, value]) => value !== undefined)
    .map(([name, value]) => `${name}=${encodeURIComponent(value!)}`)
    .join('; ');
}

type Refresh = (refreshToken: string) => Promise<AuthResponse>;

/**
 * Requests that arrive together carry the same refresh token, and each token works once.
 * They share one call. The answer is kept briefly for requests the browser had already sent
 * with the old cookie.
 */
// ponytail: in memory, so each Nuxt instance has its own. With several instances, use
// sticky sessions or share this through Redis.
const KEEP_MS = 10_000;
const refreshes = new Map<string, Promise<AuthResponse>>();

export function refreshOnce(refreshToken: string, refresh: Refresh): Promise<AuthResponse> {
  const pending = refreshes.get(refreshToken);
  if (pending) return pending;

  const result = refresh(refreshToken);
  refreshes.set(refreshToken, result);
  const forget = () => refreshes.delete(refreshToken);
  result.then(() => setTimeout(forget, KEEP_MS).unref(), forget);
  return result;
}

/** Renew the session if its access token has gone and there is a refresh token to do it with. */
export async function renewSession(event: H3Event, refresh: Refresh): Promise<void> {
  const refreshToken = getCookie(event, REFRESH_COOKIE);
  if (!refreshToken || getCookie(event, ACCESS_COOKIE)) return;

  try {
    startSession(event, await refreshOnce(refreshToken, refresh));
  } catch (error) {
    // Only a clear "no" ends the session. If the API is down, keep the cookies and try later.
    if ((error as { status?: number }).status === 401) endSession(event);
  }
}

/** True when a request that changes data did not come from one of our own pages. */
export function isCrossSiteWrite(event: H3Event, siteUrl = ''): boolean {
  if (['GET', 'HEAD', 'OPTIONS'].includes(event.method)) return false;

  // Browsers send Origin with every such request, so a missing one is refused as well.
  const origin = getRequestHeader(event, 'origin');
  if (!origin || !URL.canParse(origin)) return true;
  const host = siteUrl ? new URL(siteUrl).host : getRequestHeader(event, 'host');
  return new URL(origin).host !== host;
}

/** The visitor's address. Each trusted proxy vouches for one entry from the right. */
export function clientIp(event: H3Event, trustedProxies: number): string {
  const forwarded = getRequestHeader(event, 'x-forwarded-for')?.split(',').map((ip) => ip.trim()) ?? [];
  const chain = [...forwarded, event.node.req.socket.remoteAddress ?? ''];
  return chain[Math.max(0, chain.length - 1 - trustedProxies)] ?? '';
}
