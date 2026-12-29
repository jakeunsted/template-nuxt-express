---
name: add-page
description: Add a page or form to the Nuxt app, including signed-in pages and reading or changing data through the API. Use when building any new screen in apps/web.
---

# Add a page

Read `apps/web/app/pages/notes.vue` and `apps/web/app/components/NoteForm.vue` first. They show the whole pattern.

1. Create `apps/web/app/pages/<name>.vue`. The file name is the address.
2. Signed-in only? Add `definePageMeta({ middleware: 'auth' })`. This decides what people see. The API is what protects the data.
3. Set a title with `useHead({ title: '…' })`.
4. Add a link in `app.vue` if people need to find it.

## Data

- **Reading:** `await useFetch('/api/<resource>')`. It runs on the server for the first load and reuses the result in the browser.
- **Changing:** `await $fetch('/api/<resource>', { method, body })` inside an event handler, then `refresh()`.
- `/api/**` already reaches Express with the person's token attached. Do not add a Nuxt server route just to pass a request along, and never call port 3001 from the browser.
- Import types from `@app/shared`.

## Every screen needs

- an empty state that says what to do next
- an error state, using `errorMessage(error)` with `role="alert"`
- a visible label on every field, and buttons that say what they do
- a disabled submit button while saving
- daisyUI classes and the theme's colour names, never raw hex values, so dark mode keeps working

## Done when

`npm run typecheck` passes, and you have used the page in a browser at phone and desktop widths, signed in and signed out, in light and dark mode.
