#!/usr/bin/env node
// Turns a fresh copy of this template into your project. Safe to run again: existing
// .env files are left alone.
//
//   npm run setup                                  create .env files
//   npm run setup -- my-project                    also rename the project
//   npm run setup -- my-project --db-port 5433     use another Postgres port
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

const ENV_DIRS = ['.', 'apps/api', 'apps/web'];

export function setup(root, { name, dbPort = '5432' } = {}) {
  if (name && !/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name)) {
    throw new Error(`"${name}" is not a valid name. Use lowercase words joined by hyphens, like my-project.`);
  }
  if (!/^\d{2,5}$/.test(dbPort)) throw new Error(`"${dbPort}" is not a valid port.`);

  const edit = (file, change) => {
    const target = path.join(root, file);
    writeFileSync(target, change(readFileSync(target, 'utf8')));
    console.log(`updated ${file}`);
  };

  for (const dir of ENV_DIRS) {
    const file = path.join(dir, '.env');
    if (existsSync(path.join(root, file))) {
      console.log(`kept    ${file} (already exists)`);
      continue;
    }
    const contents = readFileSync(path.join(root, dir, '.env.example'), 'utf8')
      .replace(/^JWT_SECRET=$/m, `JWT_SECRET=${randomBytes(48).toString('base64url')}`)
      .replace(/^POSTGRES_PORT=.*$/m, `POSTGRES_PORT=${dbPort}`)
      .replace(/^(DATABASE_URL=.*@localhost:)\d+/m, `$1${dbPort}`);
    writeFileSync(path.join(root, file), contents, { mode: 0o600 });
    console.log(`created ${file}`);
  }

  if (!name) return;
  const title = name.split('-').map((word) => word[0].toUpperCase() + word.slice(1)).join(' ');
  const rename = (json) => {
    const data = JSON.parse(json);
    data.name = name;
    if (data.packages?.['']) data.packages[''].name = name;
    return `${JSON.stringify(data, null, 2)}\n`;
  };
  edit('package.json', rename);
  edit('package-lock.json', rename);
  edit('packages/shared/src/index.ts', (source) =>
    source.replace(/APP_NAME = '.*'/, `APP_NAME = '${title}'`),
  );
}

if (import.meta.main) {
  try {
    const { values, positionals } = parseArgs({
      allowPositionals: true,
      options: { 'db-port': { type: 'string' } },
    });
    setup(path.resolve(import.meta.dirname, '..'), { name: positionals[0], dbPort: values['db-port'] });
    console.log('\nNext: docker compose up -d --wait && npm run db:migrate && npm run dev');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
