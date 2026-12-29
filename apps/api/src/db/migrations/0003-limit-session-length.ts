import { DataTypes } from 'sequelize';
import type { Migration } from '../migrate.ts';

const column = 'session_expires_at';

export const up: Migration = async ({ context }) => {
  await context.addColumn('refresh_tokens', column, { type: DataTypes.DATE });
  await context.sequelize.query(`UPDATE refresh_tokens SET ${column} = created_at + interval '90 days'`);
  await context.changeColumn('refresh_tokens', column, { type: DataTypes.DATE, allowNull: false });
};

export const down: Migration = async ({ context }) => {
  await context.removeColumn('refresh_tokens', column);
};
