/**
 * OpenAI embeddings — `text-embedding-3-small` only, batched up to
 * EMBEDDING_BATCH_SIZE inputs per API call. Returns a Result so callers
 * can decide whether to fail loud or proceed without embeddings.
 */
import OpenAI from "openai";

import { getServerEnv } from "@/lib/env";
import {
  EMBEDDING_MODEL,
  EMBEDDING_BATCH_SIZE,
  EMBEDDING_DIMENSIONS,
} from "@/lib/constants";
import { type Result, ok, err } from "@/lib/result";

let client: OpenAI | null = null;
function openai(): OpenAI {
  if (client) return client;
  client = new OpenAI({ apiKey: getServerEnv().OPENAI_API_KEY });
  return client;
}

export type EmbeddingError =
  | { kind: "openai"; message: string };

export async function embedTexts(
  texts: string[],
): Promise<Result<number[][], EmbeddingError>> {
  if (texts.length === 0) return ok([]);

  const out: number[][] = [];
  for (let i = 0; i < texts.length; i += EMBEDDING_BATCH_SIZE) {
    const batch = texts.slice(i, i + EMBEDDING_BATCH_SIZE);
    try {
      const res = await openai().embeddings.create({
        model: EMBEDDING_MODEL,
        input: batch,
        dimensions: EMBEDDING_DIMENSIONS,
      });
      // Sort by index defensively — OpenAI guarantees order, but we double-check.
      const sorted = [...res.data].sort((a, b) => a.index - b.index);
      for (const row of sorted) {
        out.push(row.embedding as number[]);
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : "unknown embedding error";
      return err({ kind: "openai", message });
    }
  }
  return ok(out);
}

export async function embedOne(
  text: string,
): Promise<Result<number[], EmbeddingError>> {
  const result = await embedTexts([text]);
  if (result.isErr()) return err(result.error);
  const first = result.value[0];
  if (!first) return err({ kind: "openai", message: "empty embedding response" });
  return ok(first);
}
