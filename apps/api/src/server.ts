import { app } from './app.ts';
import { sequelize } from './db/sequelize.ts';
import { env } from './env.ts';

const server = app.listen(env.PORT, (error) => {
  if (error) throw error;
  console.log(`API listening on http://localhost:${env.PORT}`);
});

for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.once(signal, () => {
    // Let requests in progress finish before the database connection goes away.
    server.close(() => void sequelize.close().then(() => process.exit(0)));
    server.closeIdleConnections();
  });
}
