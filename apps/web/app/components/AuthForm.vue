<script setup lang="ts">
const props = defineProps<{ mode: 'login' | 'register' }>();

const route = useRoute();
const { login, register } = useAuth();
const form = reactive({ name: '', email: '', password: '' });
const error = ref('');
const busy = ref(false);
const isRegister = props.mode === 'register';

async function submit() {
  error.value = '';
  busy.value = true;
  try {
    await (isRegister ? register(form) : login(form));
    await navigateTo(safeNext(route.query.next));
  } catch (cause) {
    error.value = errorMessage(cause);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <section class="mx-auto max-w-sm">
    <h1 class="text-4xl">{{ isRegister ? 'Create an account' : 'Sign in' }}</h1>
    <!-- method="post" keeps the password out of the address bar if someone submits before scripts load -->
    <form method="post" class="mt-8 grid gap-5" @submit.prevent="submit">
      <label v-if="isRegister" class="grid gap-1.5 font-medium">
        Name
        <input v-model="form.name" class="input w-full" name="name" autocomplete="name" required maxlength="100" />
      </label>
      <label class="grid gap-1.5 font-medium">
        Email
        <input v-model="form.email" class="input w-full" name="email" type="email" autocomplete="email" required />
      </label>
      <div class="grid gap-1.5">
        <label for="password" class="font-medium">Password</label>
        <input
          id="password"
          v-model="form.password"
          class="input w-full"
          name="password"
          type="password"
          :autocomplete="isRegister ? 'new-password' : 'current-password'"
          :minlength="isRegister ? 8 : undefined"
          :aria-describedby="isRegister ? 'password-hint' : undefined"
          required
        />
        <p v-if="isRegister" id="password-hint" class="text-sm">At least 8 characters.</p>
      </div>
      <p v-if="error" role="alert" class="font-medium text-error">{{ error }}</p>
      <button class="btn btn-primary" :disabled="busy">{{ isRegister ? 'Create account' : 'Sign in' }}</button>
    </form>
    <p class="mt-6">
      {{ isRegister ? 'Already have an account?' : 'New here?' }}
      <NuxtLink :to="{ path: isRegister ? '/login' : '/register', query: route.query }" class="link link-primary">
        {{ isRegister ? 'Sign in' : 'Create an account' }}
      </NuxtLink>
    </p>
  </section>
</template>
