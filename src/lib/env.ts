import { z } from "zod";

// Empty values are removed before validation, so "missing" is the only way to fail.
const required = (message = "is required") => z.string(message);

const publicSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url("must be your Supabase project URL"),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: required(),
  NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3000"),
  NEXT_PUBLIC_ENABLE_EMAIL_AUTH: z.enum(["true", "false"]).default("false"),
});

const baseServerSchema = publicSchema.extend({
  SUPABASE_SERVICE_ROLE_KEY: required(),
  DATABASE_URL: required(),
  DIRECT_URL: required(),
  GEMINI_API_KEY: required(),
  GEMINI_MODEL: required("is required (for example gemini-3.8-flash)"),
  GEMINI_EMBEDDING_MODEL: z.string().default("gemini-embedding-001"),
  // Which provider writes text. Embeddings always use Gemini.
  LLM_PROVIDER: z.enum(["gemini", "groq"], 'must be "gemini" or "groq"').default("gemini"),
  GROQ_API_KEY: z.string().optional(),
  GROQ_MODEL: z.string().default("openai/gpt-oss-120b"),
  GROQ_VISION_MODEL: z.string().default("qwen/qwen3.8-27b"),
  GMAIL_USER: z.email("must be the Gmail address that sends notifications"),
  GMAIL_APP_PASSWORD: required(),
  EMAIL_FROM_NAME: z.string().default("HireLoop"),
  ADMIN_TEST_SECRET: z.string().min(16, "must be at least 16 characters").optional(),
  // Lets Vercel's schedule call /api/cron/retry. Without it that route stays locked.
  // Verifies Cal.com's booking notifications. Without it /api/webhooks/cal stays locked.
  CAL_WEBHOOK_SECRET: z.string().min(16, "must be at least 16 characters").optional(),
  CRON_SECRET: z.string().min(16, "must be at least 16 characters").optional(),
});

export const serverSchema = baseServerSchema.superRefine((env, context) => {
  if (env.LLM_PROVIDER === "groq" && !env.GROQ_API_KEY) {
    context.addIssue({
      code: "custom",
      path: ["GROQ_API_KEY"],
      message: 'is required when LLM_PROVIDER is "groq"',
    });
  }
});

export type PublicEnv = z.infer<typeof publicSchema>;
export type ServerEnv = z.infer<typeof serverSchema>;

// An empty line such as `ADMIN_TEST_SECRET=` should behave like "not set".
function dropEmpty(source: Record<string, string | undefined>) {
  return Object.fromEntries(Object.entries(source).filter(([, value]) => value?.trim()));
}

export function parseEnv<T extends z.ZodType>(
  schema: T,
  source: Record<string, string | undefined>,
): z.infer<T> {
  const result = schema.safeParse(dropEmpty(source));
  if (result.success) return result.data;

  // Only variable names and rules are printed, never values.
  const problems = result.error.issues
    .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
    .join("\n");
  throw new Error(
    `Invalid environment variables. Check .env.local against .env.example:\n${problems}`,
  );
}

let cachedPublic: PublicEnv | undefined;
let cachedServer: ServerEnv | undefined;

export function publicEnv(): PublicEnv {
  // Each NEXT_PUBLIC_ variable must be referenced literally so Next.js can inline it
  // into the browser bundle.
  cachedPublic ??= parseEnv(publicSchema, {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_ENABLE_EMAIL_AUTH: process.env.NEXT_PUBLIC_ENABLE_EMAIL_AUTH,
  });
  return cachedPublic;
}

export function serverEnv(): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error("serverEnv() must never be called in the browser");
  }
  cachedServer ??= parseEnv(serverSchema, process.env);
  return cachedServer;
}
