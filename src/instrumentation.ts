// Runs once when the server starts, so a missing variable fails immediately with a
// readable message instead of on the first request that happens to need it.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { serverEnv } = await import("@/lib/env");
  serverEnv();
}
