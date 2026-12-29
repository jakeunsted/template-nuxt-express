<script setup lang="ts">
definePageMeta({ middleware: 'guest' });
useHead({ title: 'Sign in' });
</script>

<template>
  <AuthForm mode="login" />
</template>
