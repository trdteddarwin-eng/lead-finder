// PLACEHOLDER — restyled when Stitch designs land
"use client";

import { useState, useTransition } from "react";

import { updateProfile } from "@/app/_actions/profile";

interface Props {
  defaultName: string;
}

export default function ProfileForm({ defaultName }: Props) {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<
    | { kind: "idle" }
    | { kind: "ok" }
    | { kind: "error"; message: string }
  >({ kind: "idle" });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setStatus({ kind: "idle" });
        startTransition(async () => {
          const res = await updateProfile(fd);
          if (res.ok) {
            setStatus({ kind: "ok" });
          } else {
            setStatus({ kind: "error", message: res.error });
          }
        });
      }}
      className="flex flex-col gap-3"
    >
      <label className="text-sm" htmlFor="full_name">
        Full name
      </label>
      <input
        id="full_name"
        name="full_name"
        type="text"
        required
        defaultValue={defaultName}
        className="border border-gray-300 rounded px-3 py-2 text-sm"
      />
      <button
        type="submit"
        disabled={isPending}
        className="self-start bg-gray-900 text-white rounded px-3 py-2 text-sm disabled:opacity-50"
      >
        {isPending ? "Saving…" : "Save"}
      </button>
      {status.kind === "ok" ? (
        <p className="text-xs text-green-700">Saved.</p>
      ) : null}
      {status.kind === "error" ? (
        <p className="text-xs text-red-600">{status.message}</p>
      ) : null}
    </form>
  );
}
