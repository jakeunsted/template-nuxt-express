import { randomBytes } from 'node:crypto';

/**
 * Sends a Content-Security-Policy with every page, so a script someone manages to inject will not
 * run. Nuxt's own scripts carry a nonce that changes on each request.
 *
 * Using another site's images, fonts, scripts or API? Add it to the matching line. Do not
 * prerender pages while this is on, because they would all share one nonce.
 */
const policy = (nonce: string): string =>
  [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');

export default defineNitroPlugin((nitro) => {
  // Vite's development server needs inline scripts and a websocket.
  if (import.meta.dev) return;

  nitro.hooks.hook('render:html', (html, { event }) => {
    const nonce = randomBytes(16).toString('base64');
    setResponseHeader(event, 'Content-Security-Policy', policy(nonce));

    // Only the parts Nuxt writes. `body` holds the rendered page, which must not get a nonce.
    const allow = (chunks: string[]) =>
      chunks.map((chunk) => chunk.replace(/<script(?=[\s>])/g, `<script nonce="${nonce}"`));
    html.head = allow(html.head);
    html.bodyPrepend = allow(html.bodyPrepend);
    html.bodyAppend = allow(html.bodyAppend);
  });
});
