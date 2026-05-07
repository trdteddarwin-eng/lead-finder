import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LeadFinder - Find the owner of any local business in 60 seconds",
  description:
    "Agentic RAG over company websites. Type an industry + city, get the owner's name, email, and an AI that answers questions about each lead in real time.",
  metadataBase: new URL(
    process.env["NEXT_PUBLIC_APP_URL"] ?? "http://localhost:3000",
  ),
  openGraph: {
    title: "LeadFinder",
    description:
      "Find the owner of any local business in 60 seconds. Then ask the AI anything about them.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
