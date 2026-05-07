/**
 * Upstash Redis + Ratelimit. Sliding-window enforcement for
 * - 1 demo per email per day
 * - 3 demos per IP per day
 *
 * The legacy `demo_users` Postgres table is still written for
 * backwards-compat with the old admin dashboard, but Upstash is
 * the source of truth for rate-limit decisions.
 */
import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";

import { getServerEnv } from "@/lib/env";
import {
  RATE_LIMIT_PER_EMAIL_PER_DAY,
  RATE_LIMIT_PER_IP_PER_DAY,
} from "@/lib/constants";

let redisCached: Redis | null = null;
let emailLimiterCached: Ratelimit | null = null;
let ipLimiterCached: Ratelimit | null = null;

export function redis(): Redis {
  if (redisCached) return redisCached;
  const env = getServerEnv();
  redisCached = new Redis({
    url: env.UPSTASH_REDIS_REST_URL,
    token: env.UPSTASH_REDIS_REST_TOKEN,
  });
  return redisCached;
}

export function emailLimiter(): Ratelimit {
  if (emailLimiterCached) return emailLimiterCached;
  emailLimiterCached = new Ratelimit({
    redis: redis(),
    limiter: Ratelimit.slidingWindow(RATE_LIMIT_PER_EMAIL_PER_DAY, "1 d"),
    analytics: true,
    prefix: "rl:email",
  });
  return emailLimiterCached;
}

export function ipLimiter(): Ratelimit {
  if (ipLimiterCached) return ipLimiterCached;
  ipLimiterCached = new Ratelimit({
    redis: redis(),
    limiter: Ratelimit.slidingWindow(RATE_LIMIT_PER_IP_PER_DAY, "1 d"),
    analytics: true,
    prefix: "rl:ip",
  });
  return ipLimiterCached;
}
