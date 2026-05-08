// PLACEHOLDER — restyled when Stitch designs land
"use client";

import { useTransition } from "react";

import { deleteAccount } from "@/app/_actions/profile";

export default function DeleteAccountButton() {
  const [isPending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => {
        if (
          !confirm(
            "Delete your account? This removes your profile and all saved leads. This cannot be undone.",
          )
        ) {
          return;
        }
        startTransition(async () => {
          await deleteAccount();
        });
      }}
      className="text-sm border border-red-300 text-red-700 rounded px-3 py-2 hover:bg-red-50 disabled:opacity-50"
    >
      {isPending ? "Deleting…" : "Delete account"}
    </button>
  );
}
