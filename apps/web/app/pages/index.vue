<script setup lang="ts">
const { user } = useAuth();
const { data: status, refresh, pending } = await useFetch('/api/status');

const checks = computed(() => [
  { name: 'Nuxt', job: 'Renders pages and keeps your session.', ok: true, fix: '' },
  {
    name: 'Express',
    job: 'Handles accounts and data.',
    ok: status.value?.api,
    fix: 'Not answering. Start it with npm run dev and look for errors in the terminal.',
  },
  {
    name: 'Postgres',
    job: 'Stores everything.',
    ok: status.value?.database,
    fix: status.value?.api
      ? 'Not reachable. Start it with docker compose up -d.'
      : 'Cannot be checked until Express is running.',
  },
]);
const allOk = computed(() => checks.value.every((check) => check.ok));
</script>

<template>
  <div class="grid gap-12 md:grid-cols-[3fr_2fr] md:items-start">
    <section>
      <h1 class="text-5xl leading-[1.05] sm:text-6xl">
        {{ allOk ? 'Everything is connected.' : 'Almost connected.' }}
      </h1>
      <p class="mt-6 max-w-prose text-lg">
        Accounts, sessions and a small notes feature already work. Try them, then replace this page with your own in
        <code class="rounded bg-base-300/60 px-1.5 py-0.5 text-base">app/pages/index.vue</code>.
      </p>
      <NuxtLink :to="user ? '/notes' : '/register'" class="btn btn-primary btn-lg mt-8">
        {{ user ? 'Open your notes' : 'Create an account' }}
      </NuxtLink>
    </section>

    <section aria-labelledby="checks-title">
      <h2 id="checks-title" class="sr-only">Service checks</h2>
      <ol class="border-l-4 border-accent pl-6">
        <li v-for="check in checks" :key="check.name" class="py-4 first:pt-0">
          <p class="flex items-baseline justify-between gap-4">
            <span class="font-display text-2xl font-bold">{{ check.name }}</span>
            <span :class="check.ok ? 'text-success' : 'text-error'" class="font-semibold">
              {{ check.ok ? 'Running' : 'Not running' }}
            </span>
          </p>
          <p class="mt-1">{{ check.ok ? check.job : check.fix }}</p>
        </li>
      </ol>
      <button type="button" class="btn btn-ghost mt-2 ml-3" :disabled="pending" @click="refresh()">Check again</button>
    </section>
  </div>
</template>
