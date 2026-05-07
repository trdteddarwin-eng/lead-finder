import type { Config } from "tailwindcss";

/**
 * LeadFinder — Tailwind 4 config.
 *
 * Tokens are defined in `app/globals.css` via `@theme {}` (Tailwind 4 syntax).
 * This file maps a few extras the CSS theme block doesn't cover and wires the
 * font families through to Tailwind's `font-display` / `font-sans` / `font-mono`
 * utilities.
 */
const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ["var(--font-display)"],
        sans: ["var(--font-sans)"],
        mono: ["var(--font-mono)"],
      },
      letterSpacing: {
        tightest: "-0.025em",
        editorial: "-0.02em",
      },
      maxWidth: {
        "prose-narrow": "58ch",
        "prose-wide": "72ch",
      },
    },
  },
  plugins: [],
};

export default config;
