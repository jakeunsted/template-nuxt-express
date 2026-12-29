/** Look up the visitor while rendering, so pages never flash the wrong signed-in state. */
export default defineNuxtPlugin(async () => {
  const { user } = useAuth();
  user.value = (await useRequestFetch()('/api/session')).user;
});
