/**
 * POST /api/chat/[leadId]
 * Body: { session_id?, question }
 *
 * Streams Claude's response as Server-Sent Events. The client should
 * connect with EventSource (or fetch + ReadableStream).
 *
 * Events emitted:
 *   - "session"   { session_id }     (always first; new session if none provided)
 *   - "citations" ChatCitation[]     (after retrieval)
 *   - "token"     string             (streamed text deltas)
 *   - "done"      { promptVersion }
 *   - "error"     { message }
 */
import { z } from "zod";

import { runAgent } from "@/agents/website-rag-agent";
import { supabase } from "@/lib/supabase";
import { newRequestId, withRequestId } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const Body = z.object({
  session_id: z.string().uuid().optional(),
  question: z.string().min(1).max(2000),
  user_email: z.string().email().optional(),
});

const ParamSchema = z.object({ leadId: z.string().uuid() });

function sse(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ leadId: string }> },
): Promise<Response> {
  const requestId = newRequestId();
  const log = withRequestId(requestId);

  const resolvedParams = await params;
  const paramsParsed = ParamSchema.safeParse(resolvedParams);
  if (!paramsParsed.success) {
    return new Response(JSON.stringify({ ok: false, error: "invalid leadId" }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }
  const { leadId } = paramsParsed.data;

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return new Response(JSON.stringify({ ok: false, error: "invalid JSON" }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }
  const parsed = Body.safeParse(raw);
  if (!parsed.success) {
    return new Response(JSON.stringify({ ok: false, error: "invalid body" }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }

  const { session_id, question, user_email } = parsed.data;
  const sb = supabase();

  // Resolve session: create one if not provided.
  let sessionId = session_id;
  if (!sessionId) {
    const { data, error } = await sb
      .from("chat_sessions")
      .insert({ lead_id: leadId, user_email: user_email ?? null })
      .select("id")
      .single<{ id: string }>();
    if (error || !data) {
      return new Response(JSON.stringify({ ok: false, error: error?.message ?? "session" }), {
        status: 500,
        headers: { "content-type": "application/json" },
      });
    }
    sessionId = data.id;
  }

  // Persist user message.
  await sb
    .from("chat_messages")
    .insert({ session_id: sessionId, role: "user", content: question });

  log.info({ leadId, sessionId }, "chat: stream start");

  const t0 = Date.now();
  let assistantText = "";
  let lastCitations: unknown = [];
  let promptVersion: string | null = null;

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      controller.enqueue(encoder.encode(sse("session", { session_id: sessionId })));
      try {
        for await (const ev of runAgent({ leadId, question, requestId })) {
          if (ev.type === "citations") {
            lastCitations = ev.data;
            controller.enqueue(encoder.encode(sse("citations", ev.data)));
          } else if (ev.type === "token") {
            assistantText += String(ev.data);
            controller.enqueue(encoder.encode(sse("token", ev.data)));
          } else if (ev.type === "done") {
            const data = ev.data as { promptVersion?: string };
            promptVersion = data.promptVersion ?? null;
            controller.enqueue(encoder.encode(sse("done", ev.data)));
          } else if (ev.type === "error") {
            controller.enqueue(encoder.encode(sse("error", ev.data)));
          }
        }
      } catch (e) {
        const message = e instanceof Error ? e.message : "unknown error";
        controller.enqueue(encoder.encode(sse("error", { message })));
      } finally {
        controller.close();
        // Persist assistant message after the stream completes.
        try {
          await sb.from("chat_messages").insert({
            session_id: sessionId!,
            role: "assistant",
            content: assistantText,
            citations: lastCitations,
            latency_ms: Date.now() - t0,
            prompt_version: promptVersion,
          });
        } catch (err) {
          log.warn({ err: err instanceof Error ? err.message : "?" }, "chat: persist failed");
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Request-Id": requestId,
    },
  });
}
