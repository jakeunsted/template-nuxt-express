/** Powers the check on the home page. Delete both when you replace that page. */
export default defineEventHandler(async (event) => {
  const response = await fetch(new URL('/health', useRuntimeConfig(event).apiUrl), {
    signal: AbortSignal.timeout(3000),
  }).catch(() => null);
  return { api: response !== null, database: response?.ok ?? false };
});
