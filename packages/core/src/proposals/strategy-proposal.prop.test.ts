// Feature: offline strategy proposals
// Property: validation is total for every JSON value.

import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { parseStrategyProposal } from "./strategy-proposal";

describe("Strategy proposal validation is total", () => {
  it("returns success or at least one error without throwing", () => {
    fc.assert(
      fc.property(fc.jsonValue(), (input) => {
        expect(() => parseStrategyProposal(input)).not.toThrow();
        const result = parseStrategyProposal(input);
        if (!result.ok) expect(result.errors.length).toBeGreaterThan(0);
      }),
      { numRuns: 200 },
    );
  });
});
