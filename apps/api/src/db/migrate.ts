import path from 'node:path';
import { SequelizeStorage, Umzug } from 'umzug';
import { sequelize } from './sequelize.ts';

export const umzug = new Umzug({
  migrations: { glob: ['migrations/*.ts', { cwd: import.meta.dirname }] },
  context: sequelize.getQueryInterface(),
  storage: new SequelizeStorage({ sequelize }),
  logger: process.env.NODE_ENV === 'test' ? undefined : console,
});

export type Migration = typeof umzug._types.migration;

// Run as a script: `up` applies every pending migration, `down` reverts the latest one.
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const command = process.argv[2];
  try {
    if (command === 'up') await umzug.up();
    else if (command === 'down') await umzug.down();
    else throw new Error('Usage: migrate.ts up|down');
  } finally {
    await sequelize.close();
  }
}
