# AGENTS.md

Instructions for AI coding agents. Cursor, Codex and Gemini CLI read this file directly. Claude Code reads it through `CLAUDE.md`.

## What this is

An npm workspaces monorepo run with Turborepo. Node 26 or newer.

- `apps/web`: Nuxt 4, Tailwind 4 and daisyUI, on port 3000
- `apps/api`: Express 5, Sequelize 6 and Postgres, on port 3001
- `packages/shared`: zod schemas and types used by both

A request goes browser → Nuxt server → Express → Postgres. The browser never calls Express.

## Commands

Run from the repository root.

| Command | Does |
|---|---|
| `npm run dev` | Starts both apps |
| `npm run typecheck` | Checks types everywhere |
| `npm test` | Runs all tests. Needs `docker compose up -d` |
| `npm test --workspace=@app/api -- notes` | Runs one test file |
| `npm run build` | Builds the web app |
| `npm run db:migrate`, `npm run db:rollback` | Applies all pending migrations, or reverts the latest |

There is no linter. Before you call work finished, run `npm run typecheck` and `npm test`.

## Rules

**API**
- Node runs the TypeScript directly. Relative imports need the `.ts` extension, and `enum`, parameter properties and other syntax that generates code will not work.
- Routes parse input and call a service. Services hold the logic and all database access.
- Parse every request body and id with zod. Keep request schemas in `packages/shared`.
- Filter every query on personal data by the signed-in user. Return 404 for rows that belong to someone else.
- Throw `HttpError` for expected failures. Express 5 catches rejected promises, so routes need no `try`/`catch`.
- Change tables only through a new migration. Never edit a committed one and never call `sequelize.sync()`.
- Read environment variables from `src/env.ts`, not `process.env`. Add new ones to `.env.example` too.

**Web**
- Tokens stay in httpOnly cookies, handled in `apps/web/server/utils/session.ts`. Never return one to the browser.
- Any address built from a request goes through `proxyTarget`. Never pass a request path to `new URL(path, base)`, because `//evil.test` replaces the host.
- Read bodies in Nuxt server routes with `readSmallBody`, not `readBody`, which has no size limit.
- A production build blocks other sites' scripts, images and fonts. Allow new ones in `server/plugins/csp.ts` and check the page with `npm run build`.
- `/api/**` is proxied to Express automatically. Add a file under `server/api` only when Nuxt itself has work to do.
- This is Nuxt 4 with h3 v1. Ignore advice written for Nuxt 5, such as importing from `nuxt/server`.

**Everywhere**
- Never commit `.env` files or secrets.
- Prefer what is already here over a new dependency.

## Skills

Skills live in `.agents/skills`. `.claude/skills` holds links to the same folders, so edit only the originals.

- `start-project`: name and set up a fresh copy of this template
- `add-api-resource`: a new table and its endpoints
- `add-page`: a new page in the web app
- `nuxt`, `vue-best-practices`, `frontend-design`: framework and design guidance
- `tdd`, `diagnosing-bugs`, `code-review`: ways of working. The issue tracker is GitHub Issues, through the `gh` CLI
