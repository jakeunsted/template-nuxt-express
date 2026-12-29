import type { ApiError } from '@app/shared';
import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { HttpError } from '../lib/httpError.ts';

export const notFound: RequestHandler = () => {
  throw new HttpError(404, 'Not found');
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof ZodError) {
    const issues = error.issues.map(({ path, message }) => ({ path: path.join('.'), message }));
    res.status(400).json({ message: issues[0]?.message ?? 'Invalid request', issues } satisfies ApiError);
    return;
  }

  // Covers HttpError and the 4xx errors Express raises itself, such as malformed JSON.
  if (typeof error?.status === 'number' && error.status >= 400 && error.status < 500) {
    res.status(error.status).json({ message: error.message } satisfies ApiError);
    return;
  }

  console.error(error);
  res.status(500).json({ message: 'Something went wrong' } satisfies ApiError);
};
