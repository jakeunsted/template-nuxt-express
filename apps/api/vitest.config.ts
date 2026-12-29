import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { defineConfig } from 'vitest/config';

/** Tests get their own database on whichever server your .env points to. */
function testDatabaseUrl(): string {
  if (process.env.TEST_DATABASE_URL) return process.env.TEST_DATABASE_URL;
  const file = new URL('.env', import.meta.url);
  const devUrl = existsSync(file) ? parseEnv(readFileSync(file, 'utf8')).DATABASE_URL : undefined;
  const url = new URL(devUrl ?? 'postgres://postgres:postgres@localhost:5432/app');
  url.pathname += '_test';
  return url.href;
}

const env = {
  NODE_ENV: 'test',
  DATABASE_URL: testDatabaseUrl(),
  JWT_SECRET: 'test-secret-that-is-at-least-32-characters',
};
Object.assign(process.env, env);

export default defineConfig({
  test: {
    env,
    globalSetup: './test/globalSetup.ts',
    // Test files share one database.
    fileParallelism: false,
  },
});
