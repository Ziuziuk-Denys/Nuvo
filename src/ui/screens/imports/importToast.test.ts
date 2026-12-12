import { describe, expect, it } from "vitest";
import type { ImportSummary } from "../../ports/imports";
import { leftOver } from "./importToast";

const summary = (id: string, over: Partial<ImportSummary> & { missing?: number } = {}): ImportSummary => ({
  id,
  sourceKind: "spotify",
  label: id,
  targetKind: "playlist",
  createdAt: "2026-12-12T00:00:00Z",
  status: "done",
  total: 10,
  done: 10,
  needsReview: over.needsReview ?? 0,
  counts: { exact: 5, likely: 0, check: 0, already: 0, missing: over.missing ?? 0 },
  ...over,
});

describe("leftOver", () => {
  it("is empty when every song of the finished imports was placed", () => {
    expect(leftOver([summary("a")], new Set(["a"]))).toBeNull();
  });

  it("counts songs that were not found or need a look, across the imports that just finished", () => {
    const all = [summary("a", { missing: 4 }), summary("b", { needsReview: 2 }), summary("c", { missing: 9 })];
    expect(leftOver(all, new Set(["a", "b"]))).toEqual({ id: "a", count: 6 });
  });

  it("ignores imports that were not running and imports still running", () => {
    expect(leftOver([summary("a", { missing: 3, status: "running" }), summary("z", { missing: 3 })], new Set(["a"]))).toBeNull();
  });
});
