"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

interface SearchFormProps {
  className?: string;
}

interface ApiEnvelope<T> {
  ok: boolean;
  data?: T;
  error?: { kind: string; message: string };
  requestId: string;
}

export default function SearchForm({ className }: SearchFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [industry, setIndustry] = useState("");
  const [location, setLocation] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setStatus("Verifying email...");

    try {
      const verify = await fetch("/api/verify-email", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      }).then((r) => r.json() as Promise<ApiEnvelope<{ valid: boolean; reason: string }>>);

      if (!verify.ok || !verify.data?.valid) {
        setStatus(verify.data?.reason ?? "Email looks invalid.");
        setLoading(false);
        return;
      }

      setStatus("Checking access...");
      const gate = await fetch("/api/gate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      }).then(
        (r) =>
          r.json() as Promise<
            ApiEnvelope<{ allowed: boolean; reason?: string; remaining?: number }>
          >,
      );

      if (!gate.ok || !gate.data?.allowed) {
        const reason = gate.data?.reason ?? "limit_reached";
        setStatus(
          reason === "email_already_used"
            ? "You've already used your free demo. Visit /pricing for unlimited."
            : reason === "ip_daily_limit"
            ? "Daily limit hit on this network. Try again tomorrow."
            : "Demo limit reached.",
        );
        setLoading(false);
        return;
      }

      setStatus("Searching... (this can take 30-60s on a cold cache)");
      const search = await fetch("/api/search", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, industry, location }),
      }).then(
        (r) =>
          r.json() as Promise<
            ApiEnvelope<{ search_id: string; cache_tier: number; leads: unknown[] }>
          >,
      );

      if (!search.ok || !search.data?.search_id) {
        setStatus(search.error?.message ?? "Search failed.");
        setLoading(false);
        return;
      }

      router.push(`/results/${search.data.search_id}`);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Something went wrong.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className={className}>
      <div className="flex flex-col md:flex-row gap-3">
        <input
          required
          type="email"
          placeholder="you@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="flex-1 bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg px-4 py-3 outline-none focus:border-[var(--color-accent)]"
        />
        <input
          required
          type="text"
          placeholder="Industry (e.g. roofing, dentist)"
          value={industry}
          onChange={(e) => setIndustry(e.target.value)}
          className="flex-1 bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg px-4 py-3 outline-none focus:border-[var(--color-accent)]"
        />
        <input
          required
          type="text"
          placeholder="Location (e.g. Austin, TX)"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          className="flex-1 bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg px-4 py-3 outline-none focus:border-[var(--color-accent)]"
        />
      </div>
      <button
        type="submit"
        disabled={loading}
        className="mt-4 w-full md:w-auto px-6 py-3 rounded-lg bg-[var(--color-accent)] text-black font-medium disabled:opacity-50"
      >
        {loading ? "Working..." : "Find owners"}
      </button>
      {status ? (
        <p className="mt-3 text-sm text-[var(--color-muted)]">{status}</p>
      ) : null}
    </form>
  );
}
