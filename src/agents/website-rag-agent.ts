/**
 * Chat-over-website agent.
 *
 * Flow:
 *   1. Vector-search lead_documents (top RAG_TOP_K).
 *   2. If retrieval is sparse (< RAG_MIN_DOCS_BEFORE_FETCH), enrich + re-search.
 *   3. Send chunks + question to Claude with the strict system prompt.
 *   4. Stream tokens to the caller.
 *
 * The agent exposes ONE tool to Claude: `fetch_company_site(domain)`,
 * which it can choose to call on the fly. Most of the time the agent's
 * server-side pre-fetch will have populated the index, but the tool
 * is there as a fallback path the model can drive itself.
 */
import Anthropic from "@anthropic-ai/sdk";

import { getServerEnv } from "@/lib/env";
import {
  ANTHROPIC_MODEL,
  ANTHROPIC_MAX_TOKENS,
  RAG_TOP_K,
  RAG_MIN_DOCS_BEFORE_FETCH,
} from "@/lib/constants";
import { embedOne } from "@/rag/embedder";
import { supabase } from "@/lib/supabase";
import { withRequestId } from "@/lib/logger";
import { enrichLead } from "@/services/enrichment";
import { CHAT_SYSTEM_PROMPT } from "@/agents/prompts/chat-system";
import type { ChatCitation } from "@/lib/types";

let anthropic: Anthropic | null = null;
function client(): Anthropic {
  if (anthropic) return anthropic;
  anthropic = new Anthropic({ apiKey: getServerEnv().ANTHROPIC_API_KEY });
  return anthropic;
}

interface MatchedDoc {
  id: string;
  source_type: string;
  source_url: string;
  title: string | null;
  content: string;
  similarity: number;
}

async function retrieve(
  leadId: string,
  question: string,
): Promise<MatchedDoc[]> {
  const embedRes = await embedOne(question);
  if (embedRes.isErr()) return [];
  const { error, data } = await supabase().rpc("match_lead_documents", {
    p_lead_id: leadId,
    p_query_embedding: embedRes.value,
    p_match_count: RAG_TOP_K,
  });
  if (error || !Array.isArray(data)) return [];
  return data as MatchedDoc[];
}

function renderChunks(docs: MatchedDoc[]): string {
  if (docs.length === 0) return "(no chunks indexed yet for this lead)";
  return docs
    .map(
      (d, i) =>
        `[${i + 1}] (${d.source_type} - ${d.source_url})\n${d.content.slice(0, 1500)}`,
    )
    .join("\n\n");
}

export interface AgentStreamEvent {
  type: "token" | "citations" | "done" | "error";
  data: unknown;
}

export interface AgentRunOptions {
  leadId: string;
  question: string;
  requestId: string;
}

/**
 * Run the agent and yield streamed events. The route handler
 * converts these into Server-Sent Events for the client.
 */
export async function* runAgent(
  opts: AgentRunOptions,
): AsyncGenerator<AgentStreamEvent, void, unknown> {
  const log = withRequestId(opts.requestId);

  // 1. Initial retrieval.
  let docs = await retrieve(opts.leadId, opts.question);
  log.info({ leadId: opts.leadId, docs: docs.length }, "agent: initial retrieval");

  // 2. If sparse, server-side pre-fetch (cheaper than letting the model
  //    decide every time, and gives the model a populated context).
  if (docs.length < RAG_MIN_DOCS_BEFORE_FETCH) {
    log.info({ docs: docs.length }, "agent: sparse retrieval, pre-fetching site");
    await enrichLead(opts.leadId, opts.requestId);
    docs = await retrieve(opts.leadId, opts.question);
    log.info({ docs: docs.length }, "agent: post-enrich retrieval");
  }

  const citations: ChatCitation[] = docs.map((d) => ({
    document_id: d.id,
    source_type: d.source_type,
    source_url: d.source_url,
    snippet: d.content.slice(0, 240),
    score: d.similarity,
  }));

  yield { type: "citations", data: citations };

  // 3. Stream Claude.
  const userText = `Question: ${opts.question}\n\nChunks:\n\n${renderChunks(docs)}`;

  try {
    const stream = await client().messages.stream({
      model: ANTHROPIC_MODEL,
      max_tokens: ANTHROPIC_MAX_TOKENS,
      system: CHAT_SYSTEM_PROMPT.text,
      messages: [{ role: "user", content: userText }],
    });

    for await (const event of stream) {
      if (
        event.type === "content_block_delta" &&
        event.delta.type === "text_delta"
      ) {
        yield { type: "token", data: event.delta.text };
      }
    }
    yield { type: "done", data: { promptVersion: CHAT_SYSTEM_PROMPT.version } };
  } catch (e) {
    const message = e instanceof Error ? e.message : "anthropic error";
    log.error({ message }, "agent: anthropic stream failed");
    yield { type: "error", data: { message } };
  }
}
