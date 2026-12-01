import type { PoolConfig } from "pg";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

/**
 * node-postgres settings shared by the app and the seed script.
 * Remote connections are encrypted. Supabase signs its certificates with its own CA,
 * so verification is skipped unless the URL asks for it with `sslmode=verify-full`
 * and `sslrootcert=...` (see the README).
 */
export function databaseConfig(connectionString: string): PoolConfig {
  const url = new URL(connectionString);
  const needsDefaultTls = !LOCAL_HOSTS.has(url.hostname) && !url.searchParams.has("sslmode");
  return {
    connectionString,
    // Small pool: each serverless instance holds its own connections.
    max: 5,
    // Notice dead connections, and fail a stalled connect instead of waiting indefinitely.
    keepAlive: true,
    keepAliveInitialDelayMillis: 10_000,
    // Reconnecting to a distant database takes several round trips, so idle connections
    // are kept. Serverless instances are paused between requests, so they let go sooner.
    idleTimeoutMillis: process.env.VERCEL ? 30_000 : 5 * 60_000,
    connectionTimeoutMillis: 15_000,
    ...(needsDefaultTls ? { ssl: { rejectUnauthorized: false } } : {}),
  };
}
