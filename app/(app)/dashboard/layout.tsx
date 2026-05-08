// PLACEHOLDER — restyled when Stitch designs land
//
// Sidebar + header shell. Plain flexbox, system fonts, gray scale.
// No Fraunces, no ember tokens. Visual layer is throwaway.
import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/get-user";
import { signOut } from "@/app/_actions/auth";

const NAV = [
  { href: "/dashboard", label: "Home" },
  { href: "/dashboard/searches", label: "Searches" },
  { href: "/dashboard/saved", label: "Saved" },
  { href: "/dashboard/billing", label: "Billing" },
  { href: "/dashboard/settings", label: "Settings" },
] as const;

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { user } = await getCurrentUser();
  // Middleware should have already redirected, but belt-and-suspenders.
  if (!user) redirect("/sign-in");

  return (
    <div
      style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}
      className="min-h-dvh bg-white text-gray-900 flex"
    >
      <aside className="w-56 border-r border-gray-200 p-4 flex flex-col gap-1">
        <div className="text-sm font-semibold mb-4">LeadFinder</div>
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="text-sm px-2 py-1 rounded hover:bg-gray-100"
          >
            {item.label}
          </Link>
        ))}
      </aside>
      <div className="flex-1 flex flex-col">
        <header className="border-b border-gray-200 px-6 h-12 flex items-center justify-between">
          <span className="text-sm text-gray-600">{user.email}</span>
          <form action={signOut}>
            <button
              type="submit"
              className="text-sm border border-gray-300 rounded px-3 py-1 hover:bg-gray-50"
            >
              Sign out
            </button>
          </form>
        </header>
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
