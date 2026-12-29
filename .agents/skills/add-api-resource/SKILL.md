---
name: add-api-resource
description: Add a new kind of data to the Express API, end to end - migration, model, shared schema, service, routes and tests. Use when adding an endpoint, a table, or CRUD for something new, or when changing an existing table.
---

# Add an API resource

Copy the shape of notes. Read these before writing anything:

| Piece | Example |
|---|---|
| Migration | `apps/api/src/db/migrations/0002-create-notes.ts` |
| Model | `apps/api/src/models/note.ts` |
| Schemas and types | the notes section of `packages/shared/src/index.ts` |
| Service | `apps/api/src/services/notes.service.ts` |
| Routes | `apps/api/src/routes/notes.routes.ts` |
| Tests | `apps/api/test/notes.test.ts` |

## Steps

1. **Migration.** Next number, `up` and `down`. Add an index for every foreign key and for the column lists are sorted by. Column names are `snake_case`; Sequelize maps them to `camelCase`.
2. **Model.** Use `declare` for every field. End with a `toPublic…` function that names each field that may leave the API.
3. **Schemas** in `packages/shared`: one zod schema per request body, with a maximum length on every string, plus an interface for the response.
4. **Service.** All database access goes here. Throw `HttpError` for expected failures.
5. **Routes.** Parse input with the schema, call the service, return the public shape. Mount the router in `app.ts`.
6. **Tests** through HTTP, including the ownership test below.

## Ownership

Every query on data that belongs to someone must filter by `userId: res.locals.user.id`. Never take an owner id from the request. Answer 404, not 403, for other people's rows, so ids cannot be probed.

Always include the test that a second user gets 404 on read, update and delete. `notes.test.ts` has one to copy.

## Changing an existing table

Add a new migration. Never edit one that has been committed, because databases that already ran it will not run it again. Never use `sequelize.sync()`.

## Done when

`npm run db:migrate`, `npm run db:rollback` and `npm run db:migrate` again all succeed, and `npm run typecheck` and `npm test` pass.
