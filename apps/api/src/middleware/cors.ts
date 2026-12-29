import type { RequestHandler } from 'express';
import { env } from '../env.ts';

/** Lets the browser origins in CORS_ORIGINS call this API directly. Native apps do not need it. */
export const cors: RequestHandler = (req, res, next) => {
  const { origin } = req.headers;
  res.vary('Origin');

  if (origin && env.CORS_ORIGINS.includes(origin)) {
    res.set({
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    });
  }

  if (req.method === 'OPTIONS') res.sendStatus(204);
  else next();
};
