import pg from 'pg';

/** Create the test database if it is missing, then bring its tables up to date. */
export default async function setup(): Promise<void> {
  const url = new URL(process.env.DATABASE_URL!);
  const name = url.pathname.slice(1);
  if (!name.endsWith('_test')) {
    throw new Error(`Refusing to run tests on "${name}": the database name must end in _test`);
  }

  url.pathname = '/postgres';
  const client = new pg.Client({ connectionString: url.href });
  await client.connect();
  const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
  if (!rowCount) await client.query(`CREATE DATABASE ${client.escapeIdentifier(name)}`);
  await client.end();

  const { umzug } = await import('../src/db/migrate.ts');
  const { sequelize } = await import('../src/db/sequelize.ts');
  await umzug.up();
  await sequelize.close();
}
