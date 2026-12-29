/** For pages that make no sense once signed in, such as login. */
export default defineNuxtRouteMiddleware(() => {
  if (useAuth().user.value) return navigateTo('/notes');
});
