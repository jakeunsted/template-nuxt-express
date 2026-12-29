import { Sequelize } from 'sequelize';
import { env } from '../env.ts';

// For managed Postgres that needs TLS, add `?sslmode=verify-full` to DATABASE_URL.
export const sequelize = new Sequelize(env.DATABASE_URL, {
  dialect: 'postgres',
  logging: false,
  define: { underscored: true },
});
