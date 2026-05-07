/**
 * Split long text into overlapping chunks suitable for embedding.
 *
 * Token estimation is rough (~4 chars/token for English) — good enough for
 * splitting; the real token budget is enforced upstream in the LLM call.
 */
import {
  RAG_CHUNK_TOKEN_TARGET,
  RAG_CHUNK_TOKEN_OVERLAP,
} from "@/lib/constants";

const CHARS_PER_TOKEN = 4;

export interface Chunk {
  index: number;
  content: string;
}

export function chunk(text: string): Chunk[] {
  const targetChars = RAG_CHUNK_TOKEN_TARGET * CHARS_PER_TOKEN;
  const overlapChars = RAG_CHUNK_TOKEN_OVERLAP * CHARS_PER_TOKEN;

  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned.length <= targetChars) {
    return [{ index: 0, content: cleaned }];
  }

  const chunks: Chunk[] = [];
  let start = 0;
  let i = 0;
  while (start < cleaned.length) {
    const end = Math.min(start + targetChars, cleaned.length);
    // Snap to a sentence boundary if possible (look back up to 200 chars).
    let snap = end;
    if (end < cleaned.length) {
      const slice = cleaned.slice(Math.max(end - 200, start), end);
      const lastDot = slice.lastIndexOf(". ");
      if (lastDot >= 0) {
        snap = Math.max(end - 200, start) + lastDot + 1;
      }
    }
    const content = cleaned.slice(start, snap).trim();
    if (content.length > 0) {
      chunks.push({ index: i, content });
      i += 1;
    }
    if (snap >= cleaned.length) break;
    start = Math.max(snap - overlapChars, start + 1);
  }

  return chunks;
}
