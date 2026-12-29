<script setup lang="ts">
import { APP_NAME } from '@app/shared';

const { user, logout } = useAuth();

useHead({
  titleTemplate: (title) => (title ? `${title} | ${APP_NAME}` : APP_NAME),
  link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
});
</script>

<template>
  <div class="mx-auto flex min-h-dvh max-w-4xl flex-col px-5">
    <NuxtRouteAnnouncer />
    <header class="flex items-center justify-between gap-4 py-5">
      <NuxtLink to="/" class="font-display text-lg leading-tight font-bold">{{ APP_NAME }}</NuxtLink>
      <nav class="flex items-center gap-1" aria-label="Main">
        <template v-if="user">
          <NuxtLink to="/notes" class="btn btn-ghost">Notes</NuxtLink>
          <button type="button" class="btn btn-ghost" @click="logout">Sign out</button>
        </template>
        <template v-else>
          <NuxtLink to="/login" class="btn btn-ghost max-sm:btn-sm">Sign in</NuxtLink>
          <NuxtLink to="/register" class="btn btn-primary max-sm:btn-sm">Create account</NuxtLink>
        </template>
      </nav>
    </header>
    <main class="flex-1 pt-8 pb-20">
      <NuxtPage />
    </main>
  </div>
</template>
