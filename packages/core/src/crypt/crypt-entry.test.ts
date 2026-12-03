import { describe, expect, it } from "vitest";
import { parseCryptEntry } from "./crypt-entry";

const valid = {
  version: 1,
  id: "stitch-lab-m17-registry-review",
  worldId: "stitch-lab",
  seed: 1818,
  strategyId: "borrowed-number",
  rulesPath: "rules/starter-fintech-ward-b.json",
  monsterId: "m17",
  stitches: [
    { part: "idNumber", kind: "borrowed", docScore: 80, ownerAge: 9 },
    { part: "name", statedAge: 34 },
  ],
  caughtBy: {
    policyId: "ward:B",
    policyVersion: "rules-269db5f6",
    outcome: "review",
    reasonId: "registry-mismatch-review",
  },
} as const;

describe("parseCryptEntry", () => {
  it("accepts strict versioned synthetic evidence", () => {
    const result = parseCryptEntry(valid);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.entry.id).toBe(valid.id);
  });

  it.each([
    "../rules/pack.json",
    "/rules/pack.json",
    "C:\\rules\\pack.json",
    "rules\\pack.json",
    "https://example.invalid/rules.json",
    "crypt/pack.json",
    "rules/pack.txt",
    "rules/sub/pack.json",
  ])("rejects unsafe rules path %s", (rulesPath) => {
    expect(parseCryptEntry({ ...valid, rulesPath }).ok).toBe(false);
  });

  it("rejects unknown keys, truth labels and unstable ids", () => {
    expect(parseCryptEntry({ ...valid, truthLabel: "monster" }).ok).toBe(false);
    expect(parseCryptEntry({ ...valid, id: "2026-12-04" }).ok).toBe(false);
    expect(parseCryptEntry({ ...valid, id: "a1234567-1234-1234-1234-123456789abc" }).ok).toBe(false);
  });

  it("requires non-empty stitches and a caught outcome", () => {
    expect(parseCryptEntry({ ...valid, stitches: [] }).ok).toBe(false);
    expect(parseCryptEntry({ ...valid, caughtBy: { ...valid.caughtBy, outcome: "approve" } }).ok).toBe(false);
  });
});
