"use client";

import { useState, useRef, useEffect, type FormEvent } from "react";

import type { ChatCitation } from "@/lib/types";

interface Message {
  role: "user" | "assistant";
  content: string;
  citations?: ChatCitation[];
}

/**
 * Chat panel — citation-chip-led streaming UI.
 *
 * Editorial substrate: no surrounding box. Hairlines top + bottom on the message
 * stream, hairline above the input row. Assistant messages get a 1px ember
 * gutter rule (left). Citation chips render inline as `[1]`, `[2]` with the
 * number in ember mono inside a hairline-bordered chip; a Sources rail at the
 * bottom enumerates the URLs.
 */
export default function ChatPanel({ leadId }: { leadId: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [pending, setPending] = useState(false);
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 9e9, behavior: "smooth" });
  }, [messages]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!question.trim() || pending) return;
    const q = question.trim();
    setQuestion("");
    setPending(true);
    setMessages((m) => [...m, { role: "user", content: q }]);
    setMessages((m) => [...m, { role: "assistant", content: "" }]);

    const body: Record<string, unknown> = { question: q };
    if (sessionId) body["session_id"] = sessionId;

    const res = await fetch(`/api/chat/${leadId}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok || !res.body) {
      setMessages((m) => {
        const copy = [...m];
        copy[copy.length - 1] = {
          role: "assistant",
          content: "Sorry — that request failed. Try again.",
        };
        return copy;
      });
      setPending(false);
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = "";
    let citations: ChatCitation[] | undefined;
    let assistantText = "";

    function applyToLast(text: string, cites?: ChatCitation[]) {
      setMessages((m) => {
        const copy = [...m];
        const last = copy[copy.length - 1];
        if (last && last.role === "assistant") {
          copy[copy.length - 1] = {
            role: "assistant",
            content: text,
            ...(cites ? { citations: cites } : {}),
          };
        }
        return copy;
      });
    }

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const events = buf.split("\n\n");
      buf = events.pop() ?? "";
      for (const evt of events) {
        const lines = evt.split("\n");
        let event = "message";
        let dataLine = "";
        for (const line of lines) {
          if (line.startsWith("event: ")) event = line.slice(7);
          else if (line.startsWith("data: ")) dataLine = line.slice(6);
        }
        if (!dataLine) continue;
        let payload: unknown;
        try {
          payload = JSON.parse(dataLine);
        } catch {
          continue;
        }
        if (event === "session" && typeof payload === "object" && payload) {
          const sid = (payload as { session_id?: string }).session_id;
          if (sid) setSessionId(sid);
        } else if (event === "citations" && Array.isArray(payload)) {
          citations = payload as ChatCitation[];
        } else if (event === "token" && typeof payload === "string") {
          assistantText += payload;
          applyToLast(assistantText, citations);
        } else if (event === "done") {
          applyToLast(assistantText, citations);
        } else if (event === "error") {
          assistantText += "\n\n[error: stream interrupted]";
          applyToLast(assistantText, citations);
        }
      }
    }

    setPending(false);
  }

  // Aggregate citations across the whole session for the Sources rail.
  // We keep a stable index by URL so chip numbers don't reshuffle mid-stream.
  const sources: ChatCitation[] = [];
  const seen = new Set<string>();
  for (const m of messages) {
    if (m.role === "assistant" && m.citations) {
      for (const c of m.citations) {
        const key = c.source_url;
        if (!seen.has(key)) {
          seen.add(key);
          sources.push(c);
        }
      }
    }
  }
  const sourceIndex = new Map<string, number>();
  sources.forEach((s, i) => sourceIndex.set(s.source_url, i + 1));

  return (
    <div className="flex flex-col gap-8">
      {/* Stream */}
      <section
        aria-label="Chat thread"
        className="border-t border-b border-[var(--color-rule-soft)]"
      >
        <div
          ref={scrollRef}
          className="max-h-[560px] overflow-y-auto py-6 space-y-8"
        >
          {messages.length === 0 ? (
            <EmptyState />
          ) : (
            messages.map((m, i) => (
              <MessageRow key={i} m={m} sourceIndex={sourceIndex} />
            ))
          )}
        </div>
      </section>

      {/* Input row */}
      <form onSubmit={onSubmit} className="flex items-end gap-4">
        <div className="field flex-1">
          <label htmlFor="chat-input" className="field-label">
            Ask a question
          </label>
          <input
            id="chat-input"
            type="text"
            placeholder="What services do they offer?"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            className="input"
            autoComplete="off"
          />
        </div>
        <button
          type="submit"
          disabled={pending || !question.trim()}
          className="btn btn--primary"
        >
          {pending ? "Asking…" : "Ask"}
          <Arrow />
        </button>
      </form>

      {/* Sources rail */}
      {sources.length > 0 ? (
        <section
          aria-label="Sources"
          className="border-t border-[var(--color-rule-soft)] pt-6"
        >
          <p className="eyebrow mb-4">Sources</p>
          <ol className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3">
            {sources.map((s, i) => (
              <li key={s.source_url} className="flex items-start gap-3">
                <span
                  className="cite mt-0.5"
                  aria-label={`Citation ${i + 1}`}
                  data-numeric
                >
                  {i + 1}
                </span>
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[var(--color-text-tertiary)]">
                    {s.source_type}
                  </span>
                  <a
                    href={s.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[14px] text-[var(--color-ink)] truncate hover:text-[var(--color-ember)]"
                    title={s.source_url}
                  >
                    {s.source_url}
                  </a>
                </div>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="py-6">
      <p className="eyebrow mb-3">Ready</p>
      <p className="text-[16px] leading-[1.6] text-[var(--color-text-secondary)] max-w-[58ch]">
        Ask anything about this business. The agent has read their homepage,{" "}
        <span className="font-mono text-[13px]">/about</span>,{" "}
        <span className="font-mono text-[13px]">/team</span>,{" "}
        <span className="font-mono text-[13px]">/services</span>, and{" "}
        <span className="font-mono text-[13px]">/blog</span>. Every answer comes
        with citations.
      </p>
      <p className="mt-3 text-[14px] text-[var(--color-text-tertiary)]">
        Try: <em>What services do they offer?</em>
      </p>
    </div>
  );
}

function MessageRow({
  m,
  sourceIndex,
}: {
  m: Message;
  sourceIndex: Map<string, number>;
}) {
  if (m.role === "user") {
    return (
      <div className="grid grid-cols-12 gap-4">
        <div className="col-start-4 col-span-9 md:col-start-6 md:col-span-7">
          <p className="eyebrow mb-2 text-right">You</p>
          <p className="text-[15px] leading-[1.6] text-[var(--color-ink)] text-right whitespace-pre-wrap">
            {m.content}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-12 gap-4">
      <div className="col-span-12 md:col-span-10">
        <p className="eyebrow mb-2">Agent</p>
        <div className="border-l border-[var(--color-ember)] pl-4">
          <AssistantBody
            content={m.content}
            {...(m.citations ? { citations: m.citations } : {})}
            sourceIndex={sourceIndex}
          />
        </div>
      </div>
    </div>
  );
}

function AssistantBody({
  content,
  citations,
  sourceIndex,
}: {
  content: string;
  citations?: ChatCitation[];
  sourceIndex: Map<string, number>;
}) {
  if (!content) {
    return (
      <p className="text-[15px] text-[var(--color-text-tertiary)] font-mono">
        <span className="inline-block w-2 h-2 bg-[var(--color-ember)] rounded-full animate-pulse mr-2 align-middle" />
        thinking
      </p>
    );
  }

  return (
    <div className="text-[15px] leading-[1.65] text-[var(--color-ink)] whitespace-pre-wrap">
      {content}
      {citations && citations.length > 0 ? (
        <span className="ml-1 inline-flex flex-wrap gap-1 align-baseline">
          {citations.map((c) => {
            const n = sourceIndex.get(c.source_url) ?? 0;
            return (
              <a
                key={c.document_id}
                href={c.source_url}
                target="_blank"
                rel="noreferrer"
                className="cite"
                title={c.source_url}
                data-numeric
              >
                {n}
              </a>
            );
          })}
        </span>
      ) : null}
    </div>
  );
}

function Arrow() {
  return (
    <svg width="14" height="10" viewBox="0 0 14 10" fill="none" aria-hidden>
      <path
        d="M1 5h12m0 0L9 1m4 4L9 9"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="square"
      />
    </svg>
  );
}
