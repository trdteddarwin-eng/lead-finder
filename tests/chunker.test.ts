import { describe, it, expect } from "vitest";

import { chunk } from "@/rag/chunker";

describe("chunk", () => {
  it("returns a single chunk for short text", () => {
    const out = chunk("hello world");
    expect(out).toHaveLength(1);
    expect(out[0]?.content).toBe("hello world");
  });

  it("splits long text into multiple chunks with overlap", () => {
    const text = "Sentence one. Sentence two. ".repeat(500);
    const out = chunk(text);
    expect(out.length).toBeGreaterThan(1);
    // Indices are sequential.
    out.forEach((c, i) => expect(c.index).toBe(i));
    // No empty content
    out.forEach((c) => expect(c.content.length).toBeGreaterThan(0));
  });
});
