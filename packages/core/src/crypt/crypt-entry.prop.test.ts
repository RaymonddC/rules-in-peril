import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { parseCryptEntry } from "./crypt-entry";

const base = {
  version: 1,
  id: "stitch-lab-m17-registry-review",
  worldId: "stitch-lab",
  seed: 1818,
  strategyId: "borrowed-number",
  rulesPath: "rules/starter-fintech-ward-b.json",
  monsterId: "m17",
  stitches: [{ part: "name" }],
  caughtBy: {
    policyId: "ward:B",
    policyVersion: "rules-269db5f6",
    outcome: "review",
    reasonId: "registry-mismatch-review",
  },
} as const;

describe("crypt boundary properties", () => {
  it("validation is total for every JSON value", () => {
    fc.assert(fc.property(fc.jsonValue(), (input) => {
      expect(() => parseCryptEntry(input)).not.toThrow();
      const result = parseCryptEntry(input);
      if (!result.ok) expect(result.errors.length).toBeGreaterThan(0);
    }), { numRuns: 200 });
  });

  it("generated unsafe paths never pass", () => {
    fc.assert(fc.property(fc.string(), (part) => {
      const unsafe = [
        `../${part}.json`,
        `/rules/${part}.json`,
        `rules\\${part}.json`,
        `rules/sub/${part}.json`,
        `rules/${part}.txt`,
      ];
      for (const rulesPath of unsafe) {
        expect(parseCryptEntry({ ...base, rulesPath }).ok).toBe(false);
      }
    }), { numRuns: 150 });
  });
});
