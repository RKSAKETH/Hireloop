import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// The Prisma CLI does not read Next.js env files by itself.
config({ path: [".env.local", ".env"], quiet: true });

// Prisma 7 configures the CLI connection here (it replaces `directUrl` in the schema).
// Migrations need a session-mode connection, so this uses DIRECT_URL. The app itself
// connects with the pooled DATABASE_URL in src/lib/prisma.ts.
const directUrl = process.env.DIRECT_URL;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx --conditions=react-server prisma/seed.ts",
  },
  // `prisma generate` runs during npm install, before any env vars may exist.
  ...(directUrl ? { datasource: { url: directUrl } } : {}),
});
