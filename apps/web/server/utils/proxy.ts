import { createError } from 'h3';

/**
 * Turn the part of an address after /api into an address on the Express API.
 *
 * Never build this with `new URL(path, apiUrl)`: a path such as `//evil.test` would replace the
 * host, and the visitor's access token would be sent there.
 */
export function proxyTarget(path: string, apiUrl: string): string {
  const { origin } = new URL(apiUrl);
  const address = origin + path;
  if (!/^[/?]/.test(path) || !URL.canParse(address)) throw malformed();

  // From here on use only the parsed address, which has `..` and `%2e` resolved.
  const target = new URL(address);
  if (target.origin !== origin) throw malformed();

  let pathname: string;
  try {
    pathname = decodeURIComponent(target.pathname);
  } catch {
    throw malformed();
  }
  // Session endpoints return raw tokens, which must not reach the browser.
  if (/^[/\\]+auth/i.test(pathname)) throw createError({ status: 404, message: 'Not found' });

  return target.href;
}

const malformed = () => createError({ status: 400, message: 'Malformed address' });
