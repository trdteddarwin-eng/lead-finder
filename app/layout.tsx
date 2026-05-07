import type { Metadata } from "next";
import { Fraunces, IBM_Plex_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

// Fraunces — display serif. Variable axes (SOFT, WONK, opsz) used inside
// `.display` and `.display-italic` classes in globals.css. When axes are
// declared the font must be loaded as `variable`.
const fraunces = Fraunces({
  subsets: ["latin"],
  axes: ["SOFT", "WONK", "opsz"],
  weight: "variable",
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-display",
});

// IBM Plex Sans — body workhorse. AAA-friendly, designed for data-meets-humanity.
// Plex Sans is not a variable font on Google Fonts, so weights are explicit.
const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-sans",
});

// JetBrains Mono — tabular data, citations, technical chips, timing read-outs.
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: "variable",
  display: "swap",
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "LeadFinder — Find the owner of any local business in 60 seconds",
  description:
    "Type an industry and a city. Get three verified owner emails plus an AI that has already read each company's website. Cited, sourced, fast.",
  metadataBase: new URL(
    process.env["NEXT_PUBLIC_APP_URL"] ?? "http://localhost:3000",
  ),
  openGraph: {
    title: "LeadFinder",
    description:
      "Three verified owner emails in under sixty seconds. Then ask anything — answers come with citations.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${plexSans.variable} ${jetbrainsMono.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
