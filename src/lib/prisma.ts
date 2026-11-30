import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { databaseConfig } from "@/lib/database-config";
import { serverEnv } from "@/lib/env";

function createClient() {
  return new PrismaClient({ adapter: new PrismaPg(databaseConfig(serverEnv().DATABASE_URL)) });
}

// One client per server instance. In development the global survives hot reloads,
// which would otherwise open a new pool on every edit.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function getClient(): PrismaClient {
  globalForPrisma.prisma ??= createClient();
  return globalForPrisma.prisma;
}

// Lazy proxy: importing this module during `next build` must not require env vars.
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, property) {
    const client = getClient();
    const value = Reflect.get(client, property, client) as unknown;
    return typeof value === "function" ? value.bind(client) : value;
  },
});
