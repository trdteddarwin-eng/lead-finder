import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center px-6 bg-[var(--color-paper)]">
      <p className="eyebrow mb-5">Error · 404</p>
      <h1
        className="display text-[clamp(2.5rem,5vw,4rem)] leading-none"
        style={{ fontWeight: 400 }}
      >
        Not found.
      </h1>
      <p className="mt-5 max-w-[42ch] text-center text-[var(--color-text-secondary)] leading-relaxed">
        That search or lead doesn&rsquo;t exist or has expired. The cache only
        keeps results for ninety days.
      </p>
      <Link href="/" className="btn btn--primary mt-8">
        Start a new search
        <svg
          width="14"
          height="10"
          viewBox="0 0 14 10"
          fill="none"
          aria-hidden
          className="ml-1"
        >
          <path
            d="M1 5h12m0 0L9 1m4 4L9 9"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="square"
          />
        </svg>
      </Link>
    </div>
  );
}
