import { describe, expect, it } from "vitest";
import { runArenaRound } from "../arena/run-policy-world";
import { rulePolicy } from "../policy/rule-policy";
import { parseRules } from "../rules/parse";
import { makeTestWorld, TEST_SCHEMA } from "../world/test-world";
import { evaluateDefenses } from "./evaluate-defenses";

function baseRuleSet() {
  const parsed = parseRules(
    {
      rules: [
        { id: "flagged", when: { signal: "flagged", op: "=", value: true }, then: "reject" },
      ],
    },
    TEST_SCHEMA,
  );
  if (!parsed.ok) throw new Error("setup");
  return parsed.ruleSet;
}

describe("evaluateDefenses", () => {
  it("runs every Ward on the baseline world and reports all objectives", () => {
    const world = makeTestWorld(1818, 10, 5);
    const rules = baseRuleSet();
    const baseline = runArenaRound(world, rulePolicy(rules, "baseline"), 1818);
    const evaluations = evaluateDefenses(world, baseline, rules, [
      {
        id: "score-ward",
        label: "Reject high scores",
        rule: { id: "high-score", when: { signal: "score", op: ">", value: 70 }, then: "reject" },
      },
      {
        id: "compound-ward",
        label: "Review remote high scores",
        rule: {
          id: "remote-high-score",
          when: {
            all: [
              { signal: "score", op: ">", value: 70 },
              { signal: "zone", op: "=", value: "remote" },
            ],
          },
          then: "review",
        },
      },
    ]);

    expect(evaluations.map((evaluation) => evaluation.defense.id)).toEqual([
      "score-ward",
      "compound-ward",
    ]);
    expect(evaluations[0]!.round.round).toBe(1);
    expect(evaluations[0]!.round.policy.id).toBe("ward:score-ward");
    expect(evaluations[0]!.objectives).toEqual({
      residualWalkers: evaluations[0]!.round.report.totals.walked,
      villagersRejected: evaluations[0]!.round.report.byOutcome.reject.villagers,
      villagersReview: evaluations[0]!.round.report.byOutcome.review.villagers,
      conditionCount: 1,
      newSignalCount: 1,
    });
    expect(evaluations[1]!.objectives.conditionCount).toBe(2);
    expect(evaluations[1]!.objectives.newSignalCount).toBe(2);
    for (const evaluation of evaluations) {
      expect(evaluation.onParetoFrontier).toBe(evaluation.dominatedBy.length === 0);
    }
  });

  it("rejects duplicate defense ids before running", () => {
    const world = makeTestWorld(1, 1, 1);
    const rules = baseRuleSet();
    const baseline = runArenaRound(world, rulePolicy(rules), 1);
    const duplicate = {
      id: "same",
      label: "Same",
      rule: { id: "ward", when: { signal: "score", op: ">" as const, value: 70 }, then: "reject" as const },
    };
    expect(() => evaluateDefenses(world, baseline, rules, [duplicate, duplicate])).toThrow(/duplicated/);
  });
});
