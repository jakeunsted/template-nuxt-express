import express from 'express';
import helmet from 'helmet';
import { sequelize } from './db/sequelize.ts';
import { env } from './env.ts';
import { cors } from './middleware/cors.ts';
import { errorHandler, notFound } from './middleware/errorHandler.ts';
import { apiLimiter } from './middleware/rateLimit.ts';
import { authRoutes } from './routes/auth.routes.ts';
import { notesRoutes } from './routes/notes.routes.ts';

/** Kept apart from server.ts so tests can use the app without opening a port. */
export const app = express();

app.set('trust proxy', env.TRUST_PROXY);
app.use(helmet());
app.use(cors);
// Answers hold personal data and tokens, so no browser or CDN may keep a copy.
app.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

app.get('/health', async (_req, res) => {
  try {
    await sequelize.authenticate();
    res.json({ database: true });
  } catch {
    res.status(503).json({ database: false });
  }
});

app.use(apiLimiter);
app.use(express.json());

app.use('/auth', authRoutes);
app.use('/notes', notesRoutes);

app.use(notFound);
app.use(errorHandler);
