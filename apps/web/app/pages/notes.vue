<script setup lang="ts">
import type { Note } from '@app/shared';

definePageMeta({ middleware: 'auth' });
useHead({ title: 'Notes' });

type NoteFields = Pick<Note, 'title' | 'body'>;

const { data: notes, error, refresh } = await useFetch<Note[]>('/api/notes', { default: () => [] });
const editing = ref<string>();
const deleteError = ref('');

async function add(body: NoteFields) {
  await $fetch('/api/notes', { method: 'POST', body });
  await refresh();
}

async function update(id: string, body: NoteFields) {
  await $fetch(`/api/notes/${id}`, { method: 'PATCH', body });
  editing.value = undefined;
  await refresh();
}

async function remove(note: Note) {
  if (!confirm(`Delete "${note.title}"?`)) return;
  deleteError.value = '';
  try {
    await $fetch(`/api/notes/${note.id}`, { method: 'DELETE' });
    await refresh();
  } catch (cause) {
    deleteError.value = errorMessage(cause);
  }
}
</script>

<template>
  <div class="grid gap-10 md:grid-cols-[2fr_3fr] md:items-start">
    <section>
      <h1 class="text-4xl">Notes</h1>
      <NoteForm class="mt-6" submit-label="Add note" :save="add" />
    </section>

    <section aria-label="Your notes">
      <div v-if="error" role="alert" class="grid justify-items-start gap-3">
        <p class="font-medium text-error">{{ errorMessage(error) }}</p>
        <button type="button" class="btn" @click="refresh()">Try again</button>
      </div>
      <p v-else-if="!notes.length" class="border-l-4 border-accent pl-5 text-lg">
        Nothing here yet. Add your first note and it will show up here.
      </p>
      <p v-if="deleteError" role="alert" class="mb-3 font-medium text-error">{{ deleteError }}</p>
      <ul class="grid gap-3">
        <li v-for="note in notes" :key="note.id" class="rounded-box border border-base-300 bg-base-100 p-5">
          <NoteForm
            v-if="editing === note.id"
            :note="note"
            submit-label="Save changes"
            :save="(input) => update(note.id, input)"
            @cancel="editing = undefined"
          />
          <template v-else>
            <h2 class="text-xl break-words">{{ note.title }}</h2>
            <p v-if="note.body" class="mt-2 break-words whitespace-pre-wrap">{{ note.body }}</p>
            <div class="mt-3 -ml-3 flex gap-1">
              <button type="button" class="btn btn-ghost btn-sm" :aria-label="`Edit ${note.title}`" @click="editing = note.id">
                Edit
              </button>
              <button type="button" class="btn btn-ghost btn-sm" :aria-label="`Delete ${note.title}`" @click="remove(note)">
                Delete
              </button>
            </div>
          </template>
        </li>
      </ul>
    </section>
  </div>
</template>
