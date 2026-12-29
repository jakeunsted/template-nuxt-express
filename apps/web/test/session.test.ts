import type { AuthResponse } from '@app/shared';
import { createEvent, getCookie } from 'h3';
import { IncomingMessage, ServerResponse } from 'node:http';
import { Socket } from 'node:net';
import { describe, expect, it, vi } from 'vitest';
import { clientIp, isCrossSiteWrite, refreshOnce, renewSession } from '../server/utils/session';

function eventFor(headers: Record<string, string>, method = 'GET') {
  const request = new IncomingMessage(new Socket());
  Object.assign(request, { method, url: '/', headers });
  return createEvent(request, new ServerResponse(request));
}

const session = { accessToken: 'new-access', refreshToken: 'new-refresh', expiresIn: 600 } as AuthResponse;

describe('renewing a session', () => {
  it('shares one refresh between requests that arrive together, and just after', async () => {
    const refresh = vi.fn(async () => session);
    await Promise.all([1, 2, 3].map(() => refreshOnce('shared', refresh)));
    await refreshOnce('shared', refresh);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('shows the new tokens to the rest of the request', async () => {
    const event = eventFor({ cookie: 'theme=dark; refresh_token=old-1' });
    await renewSession(event, async () => session);
    expect(getCookie(event, 'access_token')).toBe('new-access');
    expect(getCookie(event, 'theme')).toBe('dark');
    expect(event.node.res.getHeader('set-cookie')).toHaveLength(2);
  });

  it('does nothing while the access token is still there', async () => {
    const refresh = vi.fn(async () => session);
    await renewSession(eventFor({ cookie: 'access_token=a; refresh_token=old-2' }), refresh);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('signs out on a 401 but not when the API is down', async () => {
    const failWith = (status: number) => async () => Promise.reject(Object.assign(new Error(), { status }));

    const refused = eventFor({ cookie: 'refresh_token=old-3' });
    await renewSession(refused, failWith(401));
    expect(getCookie(refused, 'refresh_token')).toBeUndefined();

    const down = eventFor({ cookie: 'refresh_token=old-4' });
    await renewSession(down, failWith(502));
    expect(getCookie(down, 'refresh_token')).toBe('old-4');
  });
});

describe('cross-site writes', () => {
  const host = 'example.com';

  it('allows our own pages and all reads', () => {
    expect(isCrossSiteWrite(eventFor({ host, origin: 'https://example.com' }, 'POST'))).toBe(false);
    expect(isCrossSiteWrite(eventFor({ host, origin: 'https://evil.test' }))).toBe(false);
  });

  it.each([{ origin: 'https://evil.test' }, { origin: 'null' }, {}])('refuses %o', (headers) => {
    expect(isCrossSiteWrite(eventFor({ host, ...headers }, 'DELETE'))).toBe(true);
  });

  it('compares with the configured address when there is one', () => {
    const event = eventFor({ host: 'internal:3000', origin: 'https://example.com' }, 'POST');
    expect(isCrossSiteWrite(event, 'https://example.com')).toBe(false);
  });
});

it('ignores forwarded addresses that no trusted proxy vouched for', () => {
  const event = eventFor({ 'x-forwarded-for': 'spoofed, 203.0.113.7' });
  Object.defineProperty(event.node.req.socket, 'remoteAddress', { value: '10.0.0.1' });
  expect(clientIp(event, 0)).toBe('10.0.0.1');
  expect(clientIp(event, 1)).toBe('203.0.113.7');
});
