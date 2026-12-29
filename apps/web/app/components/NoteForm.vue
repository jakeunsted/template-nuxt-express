<script setup lang="ts">
import type { Note } from '@app/shared';

const props = defineProps<{
  note?: Note;
  submitLabel: string;
  /** Saves the note. The form shows the message if this throws. */
  save: (input: { title: string; body: string }) => Promise<void>;
}>();
const emit = defineEmits<{ cancel: [] }>();

const form = reactive({ title: props.note?.title ?? '', body: props.note?.body ?? '' });
const error = ref('');
const busy = ref(false);

async function submit() {
  error.value = '';
  busy.value = true;
  try {
    await props.save({ ...form });
    if (!props.note) Object.assign(form, { title: '', body: '' });
  } catch (cause) {
    error.value = errorMessage(cause);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <form class="grid gap-3" @submit.prevent="submit">
    <label class="grid gap-1.5 font-medium">
      Title
      <input v-model="form.title" class="input w-full" required maxlength="200" />
    </label>
    <label class="grid gap-1.5 font-medium">
      Note
      <textarea v-model="form.body" class="textarea w-full" rows="3" maxlength="10000" />
    </label>
    <p v-if="error" role="alert" class="font-medium text-error">{{ error }}</p>
    <div class="flex gap-2">
      <button class="btn btn-primary" :disabled="busy">{{ submitLabel }}</button>
      <button v-if="note" type="button" class="btn btn-ghost" @click="emit('cancel')">Cancel</button>
    </div>
  </form>
</template>
