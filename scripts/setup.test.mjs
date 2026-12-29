import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { parseEnv } from 'node:util';
import { setup } from './setup.mjs';

const repo = path.resolve(import.meta.dirname, '..');

/** A throwaway copy holding only the committed files that setup touches. */
function copyTemplate(t) {
  const root = mkdtempSync(path.join(tmpdir(), 'setup-'));
  t.after(() => rmSync(root, { recursive: true }));
  t.mock.method(console, 'log', () => {});
  for (const file of [
    'package.json',
    'package-lock.json',
    '.env.example',
    'apps/api/.env.example',
    'apps/web/.env.example',
    'packages/shared/src/index.ts',
  ]) {
    cpSync(path.join(repo, file), path.join(root, file), { recursive: true });
  }
  return { root, read: (file) => readFileSync(path.join(root, file), 'utf8') };
}

test('creates env files with a secret and matching database ports', (t) => {
  const { root, read } = copyTemplate(t);
  setup(root, { dbPort: '5499' });
  const api = parseEnv(read('apps/api/.env'));
  assert.ok(api.JWT_SECRET.length >= 32);
  assert.equal(new URL(api.DATABASE_URL).port, '5499');
  assert.equal(parseEnv(read('.env')).POSTGRES_PORT, '5499');
});

test('renames the project and keeps existing env files', (t) => {
  const { root, read } = copyTemplate(t);
  setup(root);
  const before = read('apps/api/.env');
  setup(root, { name: 'tide-tables' });
  assert.equal(read('apps/api/.env'), before);
  assert.equal(JSON.parse(read('package.json')).name, 'tide-tables');
  assert.equal(JSON.parse(read('package-lock.json')).packages[''].name, 'tide-tables');
  assert.match(read('packages/shared/src/index.ts'), /APP_NAME = 'Tide Tables'/);
});

test('refuses unusable names', (t) => {
  const { root } = copyTemplate(t);
  assert.throws(() => setup(root, { name: "It's Mine" }), /not a valid name/);
});
