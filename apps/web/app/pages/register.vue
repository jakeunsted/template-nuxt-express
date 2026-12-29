<script setup lang="ts">
definePageMeta({ middleware: 'guest' });
useHead({ title: 'Create an account' });
</script>

<template>
  <AuthForm mode="register" />
</template>
