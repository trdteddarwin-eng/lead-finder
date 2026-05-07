import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6">
      <h1 className="text-3xl font-semibold">Not found</h1>
      <p className="mt-2 text-[var(--color-muted)]">
        That search or lead doesn't exist or has expired.
      </p>
      <Link
        href="/"
        className="mt-6 px-5 py-2 rounded-lg bg-[var(--color-accent)] text-black font-medium"
      >
        Start over
      </Link>
    </div>
  );
}
