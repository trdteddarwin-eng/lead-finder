import { describe, it, expect } from "vitest";

import {
  normalizeIndustry,
  normalizeLocation,
  normalizeDomain,
  searchKey,
} from "@/lib/normalize";

describe("normalizeIndustry", () => {
  it("lowercases and strips stop words", () => {
    expect(normalizeIndustry("The Best Roofing Co.")).toBe("best roofing co");
  });
  it("collapses whitespace", () => {
    expect(normalizeIndustry("  dentist  ")).toBe("dentist");
  });
});

describe("normalizeLocation", () => {
  it("treats commas as spaces", () => {
    expect(normalizeLocation("New York, NY")).toBe("new york ny");
  });
  it("removes punctuation", () => {
    expect(normalizeLocation("Austin TX!")).toBe("austin tx");
  });
});

describe("normalizeDomain", () => {
  it("strips www and lowercases", () => {
    expect(normalizeDomain("https://www.Acme.Com/path")).toBe("acme.com");
  });
  it("returns null on garbage", () => {
    expect(normalizeDomain("not a url")).toBe(null);
  });
});

describe("searchKey", () => {
  it("is stable across casing/whitespace", () => {
    expect(searchKey("Roofing", "Austin, TX")).toBe(searchKey("  roofing  ", "austin tx"));
  });
});
