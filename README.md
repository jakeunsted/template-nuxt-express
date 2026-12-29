# Nuxt + Express template

[![CI](https://github.com/jakeunsted/template-nuxt-express/actions/workflows/ci.yml/badge.svg)](https://github.com/jakeunsted/template-nuxt-express/actions/workflows/ci.yml)

A full-stack TypeScript starting point: a Nuxt 4 web app, an Express 5 API and Postgres in one repository. Accounts and sessions already work, a small notes feature shows how the pieces fit together, and Cursor, Claude Code, Codex and Gemini CLI all get instructions and skills written for this codebase.

Building a phone app instead? See [template-expo-express](https://github.com/jakeunsted/template-expo-express), which has the same API.

![The home page, showing that Nuxt, Express and Postgres are all running](docs/home.jpg)

| Notes on a desktop | On a phone, in dark mode |
|---|---|
| ![Notes page with a form on the left and three notes on the right](docs/notes.jpg) | <img src="docs/notes-mobile-dark.jpg" alt="Notes page on a phone in dark mode" width="220"> |

## What you get

- **Accounts:** register, sign in, sign out. Sessions renew themselves, and end after 28 days unused or 90 days in total.
- **An example feature:** create, edit and delete notes, from the database table to the page.
- **One set of rules:** the API's request schemas and the types the web app uses come from one shared package.
- **Tests that mean something:** API tests run over HTTP against a real Postgres database, including two people trying to read each other's data.
- **Ready to ship:** migrations, Dockerfiles and GitHub Actions.

**Stack:** Node 26, TypeScript, Nuxt 4, Vue 3, Tailwind 4, daisyUI, Express 5, Sequelize 6, Postgres 18, zod, Vitest, Turborepo.

## Quick start

You need [Node 26](https://nodejs.org) or newer and [Docker](https://www.docker.com).

Choose **Use this template** on GitHub, clone your new repository, then:

```bash
npm install
npm run setup -- my-project
docker compose up -d --wait
npm run db:migrate
npm run dev
```

Open <http://localhost:3000>. The home page tells you if anything is not running.

`npm run setup` names the project, creates the `.env` files and generates a signing secret. If port 5432 is already in use, add `--db-port 5433`.

## Structure

```
apps/
  api/                 Express API
    src/routes/        read the request, call a service
    src/services/      logic and database access
    src/models/        Sequelize models
    src/db/migrations/ table changes, in order
    test/
  web/                 Nuxt app
    app/               pages, components, composables
    server/            sessions, and the proxy to the API
packages/
  shared/              zod schemas and types used by both
.agents/skills/        skills for AI coding agents
scripts/setup.mjs
```

## Commands

| Command | Does |
|---|---|
| `npm run dev` | Starts the web app (3000) and API (3001), and reloads on changes |
| `npm test` | Runs every test. Postgres must be running |
| `npm run typecheck` | Checks types |
| `npm run build` | Builds the web app for production |
| `npm run db:migrate` | Applies new migrations |
| `npm run db:rollback` | Reverts the latest migration |

Tests use their own `app_test` database, created automatically.

## Settings

`apps/api/.env`

| Name | Default | |
|---|---|---|
| `DATABASE_URL` | | Required |
| `JWT_SECRET` | | Required, at least 32 characters |
| `PORT` | `3001` | |
| `ACCESS_TOKEN_TTL_SECONDS` | `600` | |
| `REFRESH_TOKEN_TTL_DAYS` | `28` | |
| `SESSION_MAX_DAYS` | `90` | Everyone signs in again after this long, however active they are |
| `TRUST_PROXY` | `0`, or `1` in `.env.example` | How many proxies are in front of the API. Nuxt counts as one |
| `CORS_ORIGINS` | none | Only for browsers that call the API directly |

`apps/web/.env`

| Name | Default | |
|---|---|---|
| `NUXT_API_URL` | `http://localhost:3001` | Where Nuxt finds the API |
| `NUXT_TRUST_PROXY` | `0` | How many proxies are in front of Nuxt |
| `NUXT_SITE_URL` | none | Your public address, if a proxy changes the `Host` header |

The root `.env` holds `POSTGRES_PORT` for Docker Compose.

## How sign-in works

```
browser ──cookies──▶ Nuxt server ──Bearer token──▶ Express ──▶ Postgres
```

- The browser never sees a token. Nuxt keeps both in `httpOnly` cookies and adds the access token when it passes a request to Express.
- Access tokens last 10 minutes. When one runs out, Nuxt swaps the refresh token for a new pair before handling the request, and simultaneous requests share that one swap.
- Each refresh token works once, and only its hash is stored. If a used one turns up again more than 15 seconds later, that whole session ends, because someone may have copied it.
- Nuxt refuses any request that changes data unless it came from your own site.
- Pages send a Content-Security-Policy that blocks injected scripts. To load images, fonts or scripts from another site, add it in `apps/web/server/plugins/csp.ts`.
- Passwords are hashed with bcrypt. Sign-in and registration are limited to 20 attempts per address every 15 minutes. After 50 failures on one account, each address gets only 3 tries at it. Accounts are never locked, because that would let anyone shut out their owner.

Signing out ends the session straight away, but an access token already issued stays valid until it expires.

**Not included:** email verification, password reset and social sign-in. Add the first two before you open registration to the public.

## Add a feature

Follow the notes example from bottom to top:

1. A migration in `apps/api/src/db/migrations`
2. A model, a service and routes in `apps/api/src`
3. Schemas and types in `packages/shared`
4. A test in `apps/api/test`
5. A page in `apps/web/app/pages`

Nuxt passes `/api/**` to Express, so new endpoints work in the web app without extra code. With an AI agent, ask it to use the `add-api-resource` and `add-page` skills.

## AI coding agents

`AGENTS.md` holds the commands and rules for this codebase, and `.agents/skills` holds the skills.

| Agent | Reads instructions from | Reads skills from |
|---|---|---|
| Cursor, Codex | `AGENTS.md` | `.agents/skills` |
| Gemini CLI | `AGENTS.md`, set in `.gemini/settings.json` | `.agents/skills` |
| Claude Code | `CLAUDE.md`, which imports `AGENTS.md` | `.claude/skills`, links to the same folders |

A good first message: *"Use the start-project skill to set this up as my-project."*

Written for this template: `start-project`, `add-api-resource`, `add-page`. The others are credited in [THIRD_PARTY_SKILLS.md](THIRD_PARTY_SKILLS.md).

Gemini CLI ignores a project's skills until you trust its folder, which it asks about the first time you open it there.

On Windows, turn on Developer Mode and run `git config --global core.symlinks true` before cloning, or Claude Code will not find the skills.

## Deploy

Build both images from the repository root:

```bash
docker build -f apps/api/Dockerfile -t my-api .
```

```bash
docker build -f apps/web/Dockerfile -t my-web .
```

1. Give the API `DATABASE_URL`, a new `JWT_SECRET` and `TRUST_PROXY=1`. Keep it on a private network that only Nuxt can reach.
2. Before each release, run `node src/db/migrate.ts up` in the API image.
3. Give the web app `NUXT_API_URL`, and set `NUXT_TRUST_PROXY=1` if your host puts a proxy in front of it.
4. Serve the site over HTTPS. Session cookies are marked `Secure` in production.

`GET /health` on the API answers 200 when the database is reachable and 503 when it is not.

Rate limits and the shared refresh are held in memory. Before running several copies of either app, move them to Redis or turn on sticky sessions.

## Troubleshooting

| Problem | Fix |
|---|---|
| `port is already allocated` | Something else uses 5432. Change `POSTGRES_PORT` in `.env` and the port in `apps/api/.env` |
| `JWT_SECRET must be at least 32 characters` | Run `npm run setup` |
| `relation "users" does not exist` | Run `npm run db:migrate` |
| 403 `Cross-site request refused` | Your proxy changes the `Host` header. Set `NUXT_SITE_URL` |
| The browser console says `Refused to load` | Add that site to `apps/web/server/plugins/csp.ts`. The policy is only on in production builds |
| Everyone hits the rate limit together | `TRUST_PROXY` or `NUXT_TRUST_PROXY` is too low |

## Security

Report a problem privately, as described in [SECURITY.md](SECURITY.md). Dependabot proposes dependency updates every week.

## Licence

[MIT](LICENSE)
