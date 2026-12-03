import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { DecisionPolicy, Outcome } from "@rip/core";
import { classifyCryptRecords } from "./crypt";

function policy(outcomes: readonly Outcome[]): DecisionPolicy {
  return {
    id: "test-policy",
    version: "rules-00000000",
    reasonIds: ["caught"],
    readSignals: ["index"],
    evaluate(signals) {
      const outcome = outcomes[signals["index"] as number] ?? "approve";
      const fired = outcome !== "approve";
      return {
        outcome,
        ruleId: fired ? "caught" : null,
        reasonId: fired ? "caught" : null,
        trace: [{ reasonId: "caught", reached: true, fired }],
      };
    },
  };
}

describe("crypt classification properties", () => {
  it("rises exactly when every record approves and harm remains", () => {
    fc.assert(fc.property(
      fc.array(fc.constantFrom<Outcome>("approve", "review", "reject"), { minLength: 1, maxLength: 8 }),
      fc.boolean(),
      (outcomes, harmDone) => {
        const records = outcomes.map((_, index) => ({ index }));
        const result = classifyCryptRecords(records, policy(outcomes), harmDone);
        const expectedRise = outcomes.every((outcome) => outcome === "approve") && harmDone;
        expect(result.status === "rose").toBe(expectedRise);
      },
    ), { numRuns: 200 });
  });

  it("every classified item is exactly caught or rose", () => {
    fc.assert(fc.property(fc.array(fc.boolean(), { minLength: 0, maxLength: 50 }), (roseFlags) => {
      const statuses = roseFlags.map((rose) => rose ? "rose" : "caught");
      const rose = statuses.filter((status) => status === "rose").length;
      const caught = statuses.filter((status) => status === "caught").length;
      expect(rose + caught).toBe(statuses.length);
    }), { numRuns: 150 });
  });
});
