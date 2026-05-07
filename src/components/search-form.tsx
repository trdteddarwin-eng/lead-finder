"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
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

type FieldKey = "email" | "industry" | "location";
type FieldErrors = Partial<Record<FieldKey, string>>;

interface LogEntry {
  t: string;
  text: string;
}

export default function SearchForm({ className }: SearchFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [industry, setIndustry] = useState("");
  const [location, setLocation] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [log, setLog] = useState<LogEntry[]>([]);
  const startRef = useRef<number>(0);

  function pushLog(text: string) {
    const elapsed = Math.max(0, Date.now() - startRef.current);
    const t = formatStopwatch(elapsed);
    setLog((prev) => [...prev, { t, text }]);
  }

  // Cycling status when a search is running so the user feels progress
  // even when the network is between events.
  useEffect(() => {
    if (!loading) return;
    const messages = [
      "scraping google maps",
      "deduplicating businesses",
      "resolving company domains",
      "verifying owner emails",
      "indexing /about and /team pages",
      "scoring lead quality",
    ];
    let i = 0;
    const id = window.setInterval(() => {
      pushLog(messages[i % messages.length]!);
      i += 1;
    }, 4500);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;

    const next: FieldErrors = {};
    if (!email.includes("@")) next.email = "Use a work email so we can deliver results.";
    if (industry.trim().length < 2) next.industry = "Tell us the industry — 'roofing', 'medspa', etc.";
    if (location.trim().length < 2) next.location = "City and state, like 'Austin, TX'.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setGlobalError(null);
    setLog([]);
    setLoading(true);
    startRef.current = Date.now();

    try {
      pushLog("verifying email");
      const verify = await fetch("/api/verify-email", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      }).then(
        (r) => r.json() as Promise<ApiEnvelope<{ valid: boolean; reason: string }>>,
      );

      if (!verify.ok || !verify.data?.valid) {
        setErrors({ email: verify.data?.reason ?? "Email looks invalid." });
        setLoading(false);
        return;
      }

      pushLog("checking demo access");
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
        const message =
          reason === "email_already_used"
            ? "You've already used your free demo. Visit pricing for unlimited."
            : reason === "ip_daily_limit"
            ? "Daily limit hit on this network. Try again tomorrow."
            : "Demo limit reached.";
        setGlobalError(message);
        setLoading(false);
        return;
      }

      pushLog("starting search — cold cache may take 30–60s");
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
        setGlobalError(search.error?.message ?? "Search failed. Try again.");
        setLoading(false);
        return;
      }

      pushLog("complete — opening results");
      router.push(`/results/${search.data.search_id}`);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : "Something went wrong.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className={className} aria-busy={loading}>
      <div className="grid grid-cols-1 md:grid-cols-12 gap-x-6 gap-y-5">
        <Field
          className="md:col-span-4"
          label="Work email"
          name="email"
          type="email"
          placeholder="you@company.com"
          value={email}
          onChange={setEmail}
          error={errors.email}
          autoComplete="email"
        />
        <Field
          className="md:col-span-4"
          label="Industry"
          name="industry"
          type="text"
          placeholder="roofing"
          value={industry}
          onChange={setIndustry}
          error={errors.industry}
          autoComplete="off"
        />
        <Field
          className="md:col-span-4"
          label="City + state"
          name="location"
          type="text"
          placeholder="Austin, TX"
          value={location}
          onChange={setLocation}
          error={errors.location}
          autoComplete="off"
        />
      </div>

      <div className="mt-7 flex flex-col sm:flex-row sm:items-center gap-4">
        <button type="submit" disabled={loading} className="btn btn--primary w-full sm:w-auto">
          {loading ? "Searching…" : "Find owners"}
          <Arrow />
        </button>
        <p className="font-mono text-[12px] text-[var(--color-text-tertiary)] tracking-wide">
          One free search per email. No card required.
        </p>
      </div>

      {globalError ? (
        <p
          role="alert"
          className="mt-5 font-mono text-[12px] uppercase tracking-[0.14em] text-[var(--color-destructive)]"
        >
          {globalError}
        </p>
      ) : null}

      {/* Streaming log — gives waiting a sense of motion and competence */}
      {log.length > 0 ? (
        <div
          aria-live="polite"
          className="mt-6 border-t border-[var(--color-rule-soft)] pt-5 space-y-1.5 min-h-[80px]"
        >
          {log.map((entry, i) => (
            <div key={i} className="log-line">
              <span className="log-line__time">{entry.t}</span>
              <span>{entry.text}</span>
            </div>
          ))}
        </div>
      ) : (
        // Reserve the space so the layout doesn't shift when log appears
        <div className="mt-6 min-h-[0px]" aria-hidden />
      )}
    </form>
  );
}

interface FieldProps {
  className?: string;
  label: string;
  name: FieldKey;
  type: "email" | "text";
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  error?: string | undefined;
  autoComplete?: string;
}

function Field({
  className,
  label,
  name,
  type,
  placeholder,
  value,
  onChange,
  error,
  autoComplete,
}: FieldProps) {
  const id = `field-${name}`;
  const errorId = `${id}-error`;
  return (
    <div className={`field ${className ?? ""}`}>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        aria-invalid={error ? "true" : "false"}
        aria-describedby={error ? errorId : undefined}
        className="input"
      />
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--color-destructive)] pt-1"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}

function Arrow() {
  return (
    <svg
      width="14"
      height="10"
      viewBox="0 0 14 10"
      fill="none"
      aria-hidden="true"
      className="ml-0.5"
    >
      <path
        d="M1 5h12m0 0L9 1m4 4L9 9"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="square"
      />
    </svg>
  );
}

function formatStopwatch(ms: number): string {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${pad2(m)}:${pad2(s)}`;
}
function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}
