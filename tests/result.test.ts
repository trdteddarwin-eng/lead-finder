import { describe, it, expect } from "vitest";

import { ok, err, apiErr, statusForError } from "@/lib/result";

describe("Result", () => {
  it("ok carries a value", () => {
    const r = ok(42);
    expect(r.isOk()).toBe(true);
    if (r.isOk()) expect(r.value).toBe(42);
  });
  it("err carries an error", () => {
    const r = err("nope");
    expect(r.isErr()).toBe(true);
    if (r.isErr()) expect(r.error).toBe("nope");
  });
});

describe("apiErr / statusForError", () => {
  it("maps validation -> 400", () => {
    expect(statusForError(apiErr("validation", "x"))).toBe(400);
  });
  it("maps rate_limited -> 429", () => {
    expect(statusForError(apiErr("rate_limited", "x"))).toBe(429);
  });
  it("maps not_found -> 404", () => {
    expect(statusForError(apiErr("not_found", "x"))).toBe(404);
  });
  it("maps upstream -> 502", () => {
    expect(statusForError(apiErr("upstream", "x"))).toBe(502);
  });
  it("maps internal -> 500", () => {
    expect(statusForError(apiErr("internal", "x"))).toBe(500);
  });
});
