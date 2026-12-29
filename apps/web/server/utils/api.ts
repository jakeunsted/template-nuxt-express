import type { ApiError } from '@app/shared';
import type { H3Event } from 'h3';
import { getRequestHeader } from 'h3';
import { FetchError } from 'ofetch';

/** Call the Express API from the Nuxt server, passing on the visitor's address for rate limits. */
export async function callApi<T>(event: H3Event, path: string, { body, token }: { body?: object; token?: string } = {}): Promise<T> {
  try {
    return (await $fetch(path, {
      baseURL: useRuntimeConfig(event).apiUrl,
      method: body ? 'POST' : 'GET',
      body,
      headers: {
        // Set in middleware/session.ts. Without it, everyone would share one rate limit.
        'x-forwarded-for': getRequestHeader(event, 'x-forwarded-for') ?? '',
        ...(token && { authorization: `Bearer ${token}` }),
      },
    })) as T;
  } catch (error) {
    if (error instanceof FetchError && error.status) {
      const data = error.data as ApiError | undefined;
      throw createError({ status: error.status, message: data?.message, data });
    }
    throw createError({ status: 502, message: 'The API is not responding' });
  }
}
