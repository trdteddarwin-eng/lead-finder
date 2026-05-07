"use client";

import { useState, useRef, useEffect, type FormEvent } from "react";

import type { ChatCitation } from "@/lib/types";

interface Message {
  role: "user" | "assistant";
  content: string;
  citations?: ChatCitation[];
}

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

  return (
    <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl flex flex-col h-[640px]">
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.length === 0 ? (
          <div className="text-sm text-[var(--color-muted)]">
            Ask anything about this business. The agent has read their homepage,
            /about, /team, /services, /blog. Try: <em>&quot;What services do they
            offer?&quot;</em>
          </div>
        ) : null}
        {messages.map((m, i) => (
          <Bubble key={i} m={m} />
        ))}
      </div>
      <form
        onSubmit={onSubmit}
        className="border-t border-[var(--color-border)] p-3 flex gap-3"
      >
        <input
          type="text"
          placeholder="Ask about this lead..."
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          className="flex-1 bg-transparent border border-[var(--color-border)] rounded-lg px-3 py-2 outline-none focus:border-[var(--color-accent)]"
        />
        <button
          type="submit"
          disabled={pending}
          className="px-4 py-2 rounded-lg bg-[var(--color-accent)] text-black font-medium disabled:opacity-50"
        >
          {pending ? "..." : "Ask"}
        </button>
      </form>
    </div>
  );
}

function Bubble({ m }: { m: Message }) {
  const isUser = m.role === "user";
  return (
    <div
      className={`flex ${isUser ? "justify-end" : "justify-start"}`}
    >
      <div
        className={`max-w-[80%] rounded-xl px-4 py-3 text-sm whitespace-pre-wrap ${
          isUser
            ? "bg-[var(--color-accent)] text-black"
            : "bg-[var(--color-bg)] border border-[var(--color-border)]"
        }`}
      >
        {m.content || (isUser ? "" : "...")}
        {!isUser && m.citations && m.citations.length > 0 ? (
          <div className="mt-3 pt-3 border-t border-[var(--color-border)] text-xs text-[var(--color-muted)] space-y-1">
            {m.citations.map((c, i) => (
              <div key={c.document_id}>
                <span className="text-[var(--color-accent)]">[{i + 1}]</span>{" "}
                <a
                  href={c.source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="underline"
                >
                  {c.source_type}
                </a>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
