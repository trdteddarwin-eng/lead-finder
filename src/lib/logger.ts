/**
 * Structured logger. JSON-on-prod via pino, pretty-on-dev.
 * Every API request is given a `requestId` (nanoid) and that
 * id is threaded through to every downstream log via `child()`.
 */
import pino from "pino";
import { nanoid } from "nanoid";

import { getServerEnv } from "@/lib/env";

let baseLogger: pino.Logger | null = null;

function makeLogger(): pino.Logger {
  // Pulling env lazily so client-side imports don't crash.
  let level: pino.LevelWithSilent = "info";
  try {
    level = getServerEnv().LOG_LEVEL;
  } catch {
    // env not available (e.g. during static analysis) - fall back to info.
  }

  return pino({
    level,
    base: { service: "lead-finder" },
    timestamp: pino.stdTimeFunctions.isoTime,
  });
}

export function logger(): pino.Logger {
  if (!baseLogger) baseLogger = makeLogger();
  return baseLogger;
}

export function newRequestId(): string {
  return nanoid(12);
}

export function withRequestId(requestId: string): pino.Logger {
  return logger().child({ requestId });
}
