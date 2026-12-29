import type { ApiError } from '@app/shared';
import { FetchError } from 'ofetch';

/** A message worth showing someone, from anything a request can throw. */
export function errorMessage(error: unknown): string {
  if (error instanceof FetchError) {
    // Errors raised by Nuxt wrap the API's answer in `data`; proxied ones are the answer itself.
    const data = error.data as (ApiError & { data?: ApiError }) | undefined;
    const message = data?.data?.message ?? data?.message;
    if (message) return message;
  }
  return 'Could not reach the server. Check your connection and try again.';
}

/** Only follow `?next=` to a page on this site. */
export function safeNext(next: unknown): string {
  return typeof next === 'string' && /^\/(?![/\\])/.test(next) ? next : '/notes';
}
