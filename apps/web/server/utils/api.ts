import type { ApiError } from '@app/shared';
import type { H3Event } from 'h3';
import { FetchError } from 'ofetch';

/** Call the Express API from the Nuxt server, passing on the visitor's address for rate limits. */
export async function callApi<T>(event: H3Event, path: string, body?: object): Promise<T> {
  const { apiUrl, trustProxy } = useRuntimeConfig(event);
  try {
    return (await $fetch(path, {
      baseURL: apiUrl,
      method: body ? 'POST' : 'GET',
      body,
      headers: { 'x-forwarded-for': clientIp(event, Number(trustProxy)) },
    })) as T;
  } catch (error) {
    if (error instanceof FetchError && error.status) {
      const data = error.data as ApiError | undefined;
      throw createError({ status: error.status, message: data?.message, data });
    }
    throw createError({ status: 502, message: 'The API is not responding' });
  }
}
