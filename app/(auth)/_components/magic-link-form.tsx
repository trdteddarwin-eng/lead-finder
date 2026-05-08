// PLACEHOLDER — restyled when Stitch designs land
"use client";

import { useTransition, useState } from "react";
import { useRouter } from "next/navigation";

import { signInWithMagicLink } from "@/app/_actions/auth";

interface Props {
  /** Where to redirect after successful submission (the check-email screen). */
  redirectTo?: string;
}

export default function MagicLinkForm({ redirectTo = "/check-email" }: Props) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setError(null);
        startTransition(async () => {
          const res = await signInWithMagicLink(fd);
          if (res.ok) {
            router.push(redirectTo);
          } else {
            setError(res.error);
          }
        });
      }}
      className="flex flex-col gap-3"
    >
      <label className="text-sm" htmlFor="email">
        Email
      </label>
      <input
        id="email"
        name="email"
        type="email"
        required
        autoComplete="email"
        className="border border-gray-300 rounded px-3 py-2 text-sm"
        placeholder="you@example.com"
      />
      <button
        type="submit"
        disabled={isPending}
        className="bg-gray-900 text-white rounded px-3 py-2 text-sm disabled:opacity-50"
      >
        {isPending ? "Sending…" : "Send magic link"}
      </button>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </form>
  );
}
