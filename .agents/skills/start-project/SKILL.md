---
name: start-project
description: Turn a fresh copy of this template into a named, running project, and optionally strip out the example notes feature. Use when someone has just cloned or generated the repo, or asks to rename it, set it up, or remove the example.
---

# Start a project from this template

## 1. Set up

1. Ask for the project name if it was not given. It must be lowercase words joined by hyphens.
2. Check port 5432: `lsof -nP -iTCP:5432 -sTCP:LISTEN`. If something is using it, pass `--db-port 5433` below.
3. Run, in this order:

   ```bash
   npm install
   npm run setup -- <name>
   docker compose up -d --wait
   npm run db:migrate
   npm test
   ```

`setup` never overwrites an existing `.env`. If one already exists with the wrong port, edit it.

## 2. Make it theirs

- Rewrite the opening of `README.md` for the new project and remove the screenshots.
- Replace the colours in `apps/web/app/assets/main.css` and `apps/web/public/favicon.svg`.
- Replace `apps/web/app/pages/index.vue`, then delete `apps/web/server/api/status.get.ts`.
- Update the contact details in `SECURITY.md`.
- Check that `LICENSE` names the right person, or remove it for private work.

## 3. Remove the notes example, only if asked

Build the first real feature before doing this. Notes is the pattern that `add-api-resource` and `add-page` point to.

Delete:

- `apps/api/src/db/migrations/0002-create-notes.ts`. If migrations have been applied, first run `npm run db:rollback` twice, which reverts 0003 and then 0002. Run `npm run db:migrate` after deleting the file
- `apps/api/src/models/note.ts`, `services/notes.service.ts`, `routes/notes.routes.ts`, and `apps/api/test/notes.test.ts`
- `apps/web/app/pages/notes.vue` and `apps/web/app/components/NoteForm.vue`
- the notes section of `packages/shared/src/index.ts`

Then fix what pointed at them: the route in `apps/api/src/app.ts`, the links in `app.vue` and `index.vue`, and the `/notes` fallbacks in `middleware/guest.ts` and `utils/errors.ts`.

## Done when

`npm run typecheck`, `npm test` and `npm run build` pass, and `APP_NAME` in `packages/shared/src/index.ts` is the new name.
