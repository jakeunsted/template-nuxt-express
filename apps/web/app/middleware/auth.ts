/** Add `definePageMeta({ middleware: 'auth' })` to pages that need an account. */
export default defineNuxtRouteMiddleware((to) => {
  if (!useAuth().user.value) return navigateTo({ path: '/login', query: { next: to.fullPath } });
});
