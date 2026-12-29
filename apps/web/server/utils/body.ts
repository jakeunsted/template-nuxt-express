import type { H3Event } from 'h3';
import { createError, getRequestHeader } from 'h3';

/** Plenty for a sign-in form. */
const MAX_BYTES = 10_000;

/** Read a JSON body. `readBody` has no size limit, so one huge request could use up all memory. */
export async function readSmallBody(event: H3Event): Promise<object> {
  const tooLarge = () => createError({ status: 413, message: 'Request is too large' });
  if (Number(getRequestHeader(event, 'content-length')) > MAX_BYTES) throw tooLarge();

  // The header can be missing, so count as well. Keep the connection open on a throw, or the
  // visitor never sees the answer.
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of event.node.req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > MAX_BYTES) throw tooLarge();
    chunks.push(chunk);
  }

  try {
    const body: unknown = JSON.parse(Buffer.concat(chunks).toString() || '{}');
    if (body && typeof body === 'object') return body;
  } catch {
    // Answered below.
  }
  throw createError({ status: 400, message: 'Invalid request' });
}
