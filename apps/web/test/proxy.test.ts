import { createEvent } from 'h3';
import { IncomingMessage, ServerResponse } from 'node:http';
import { Socket } from 'node:net';
import { describe, expect, it } from 'vitest';
import { readSmallBody } from '../server/utils/body';
import { proxyTarget } from '../server/utils/proxy';

const api = 'http://api.internal:3001';

describe('where the proxy sends requests', () => {
  it('keeps ordinary paths and queries', () => {
    expect(proxyTarget('/notes/1?q=a%20b', api)).toBe(`${api}/notes/1?q=a%20b`);
  });

  // Each of these once sent the visitor's token to evil.test, or could have.
  it.each(['//evil.test/x', '///evil.test', '/\\evil.test', '/\t/evil.test', '@evil.test', '.evil.test', ':80@evil.test'])(
    'never leaves the API for %j',
    (path) => {
      let host = 'refused';
      try {
        host = new URL(proxyTarget(path, api)).host;
      } catch {
        // Refusing is fine too.
      }
      expect(['refused', 'api.internal:3001']).toContain(host);
    },
  );

  it.each(['/auth/login', '/./auth/login', '/x/../auth/login', '/%2e/auth/login', '/x/%2E%2e/auth/refresh', '//auth/login', '/AUTH/login', '/%61uth/login'])(
    'hides the token endpoint %s',
    (path) => {
      expect(() => proxyTarget(path, api)).toThrow('Not found');
    },
  );

  it('refuses malformed addresses', () => {
    expect(() => proxyTarget('/%zz', api)).toThrow('Malformed address');
  });
});

describe('reading a small body', () => {
  function post(body: string, headers: Record<string, string> = {}) {
    const request = new IncomingMessage(new Socket());
    Object.assign(request, { method: 'POST', url: '/', headers });
    request.push(body);
    request.push(null);
    return createEvent(request, new ServerResponse(request));
  }

  it('parses JSON and rejects anything else', async () => {
    expect(await readSmallBody(post('{"a":1}'))).toEqual({ a: 1 });
    await expect(readSmallBody(post('nope'))).rejects.toMatchObject({ statusCode: 400 });
  });

  it('refuses a large body, whether or not its size was declared', async () => {
    await expect(readSmallBody(post('{}', { 'content-length': '999999' }))).rejects.toMatchObject({ statusCode: 413 });
    await expect(readSmallBody(post('x'.repeat(20_000)))).rejects.toMatchObject({ statusCode: 413 });
  });
});
