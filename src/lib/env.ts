/**
 * Single source of truth for environment access.
 * Validates `process.env` with Zod at boot. Crashes loudly on a missing key.
 *
 * Rule: Never read `process.env.X` anywhere else in the codebase.
 * Always import from `@/lib/env` instead.
 */
import { z } from "zod";

const EnvSchema = z.object({
  // Supabase
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  // Public Supabase values used by @supabase/ssr (browser + middleware + RSC).
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),

  // Upstash Redis (rate-limit)
  UPSTASH_REDIS_REST_URL: z.string().url(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1),

  // External APIs
  APIFY_API_TOKEN: z.string().min(1),
  ANYMAILFINDER_API_KEY: z.string().min(1),
  ANTHROPIC_API_KEY: z.string().min(1),
  OPENAI_API_KEY: z.string().min(1),

  // Public
  NEXT_PUBLIC_STRIPE_PAYMENT_LINK: z.string().url().default("https://example.com"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),

  // Misc
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

export type Env = z.infer<typeof EnvSchema>;

/**
 * `parsed` is lazy: in client builds, `process.env` only contains
 * the NEXT_PUBLIC_* vars. We avoid throwing at import time on the
 * client by deferring full validation to `getServerEnv()`.
 */
let cached: Env | null = null;

export function getServerEnv(): Env {
  if (cached) return cached;

  const parsed = EnvSchema.safeParse({
    SUPABASE_URL: process.env["SUPABASE_URL"],
    SUPABASE_SERVICE_ROLE_KEY: process.env["SUPABASE_SERVICE_ROLE_KEY"],
    NEXT_PUBLIC_SUPABASE_URL: process.env["NEXT_PUBLIC_SUPABASE_URL"],
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"],
    UPSTASH_REDIS_REST_URL: process.env["UPSTASH_REDIS_REST_URL"],
    UPSTASH_REDIS_REST_TOKEN: process.env["UPSTASH_REDIS_REST_TOKEN"],
    APIFY_API_TOKEN: process.env["APIFY_API_TOKEN"],
    ANYMAILFINDER_API_KEY: process.env["ANYMAILFINDER_API_KEY"],
    ANTHROPIC_API_KEY: process.env["ANTHROPIC_API_KEY"],
    OPENAI_API_KEY: process.env["OPENAI_API_KEY"],
    NEXT_PUBLIC_STRIPE_PAYMENT_LINK: process.env["NEXT_PUBLIC_STRIPE_PAYMENT_LINK"],
    NEXT_PUBLIC_APP_URL: process.env["NEXT_PUBLIC_APP_URL"],
    LOG_LEVEL: process.env["LOG_LEVEL"],
    NODE_ENV: process.env["NODE_ENV"],
  });

  if (!parsed.success) {
    const flat = parsed.error.flatten().fieldErrors;
    const missing = Object.entries(flat)
      .map(([key, errs]) => `  - ${key}: ${(errs ?? []).join(", ")}`)
      .join("\n");

    // We log to console here intentionally - logger depends on env.
    // eslint-disable-next-line no-console
    console.error(`\n[env] Invalid environment configuration:\n${missing}\n`);
    throw new Error("Invalid environment configuration. See logs above.");
  }

  cached = parsed.data;
  return cached;
}

/**
 * Public env subset — safe to read at the top of any module
 * because Next.js inlines NEXT_PUBLIC_* into the client bundle.
 */
export const publicEnv = {
  STRIPE_PAYMENT_LINK:
    process.env["NEXT_PUBLIC_STRIPE_PAYMENT_LINK"] ?? "https://example.com",
  APP_URL: process.env["NEXT_PUBLIC_APP_URL"] ?? "http://localhost:3000",
  SUPABASE_URL: process.env["NEXT_PUBLIC_SUPABASE_URL"] ?? "",
  SUPABASE_ANON_KEY: process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"] ?? "",
} as const;
