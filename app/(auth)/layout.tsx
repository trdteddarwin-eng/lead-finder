// PLACEHOLDER — restyled when Stitch designs land
//
// Minimal centered shell for sign-in / sign-up / check-email.
// No Fraunces, no ember tokens, no custom typography. System fonts only.
// Wired so the route group works end-to-end; the visual layer will
// be replaced wholesale in the next session.

import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div
      style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}
      className="min-h-dvh flex items-center justify-center bg-white text-gray-900 p-6"
    >
      <main className="w-full max-w-sm border border-gray-200 rounded p-6">
        {children}
      </main>
    </div>
  );
}
