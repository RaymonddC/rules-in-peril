// Feature: adversarial-arena
// Property 1: RulePolicy equivalence
// Property 2: Equal-signals label blindness

import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { arbRuleSet, arbSignalSchema, arbSignals } from "../rules/arbitraries";
import { evaluate } from "../rules/evaluate";
import { rulePolicy } from "./rule-policy";

const context = { recordIndex: 0, previousOutcomes: [] } as const;

describe("Property 1: RulePolicy equivalence", () => {
  it("returns the same outcome and rule id as the existing evaluator", () => {
    fc.assert(
      fc.property(
        arbSignalSchema().chain((schema) =>
          fc.tuple(arbRuleSet(schema), arbSignals(schema)),
        ),
        ([ruleSet, signals]) => {
          const expected = evaluate(ruleSet, signals);
          const actual = rulePolicy(ruleSet).evaluate(signals, context);

          expect(actual.outcome).toBe(expected.outcome);
          expect(actual.ruleId).toBe(expected.ruleId);
          expect(actual.reasonId).toBe(expected.ruleId);
        },
      ),
      { numRuns: 200 },
    );
  });

  it("traces every reason once and fires at most one", () => {
    fc.assert(
      fc.property(
        arbSignalSchema().chain((schema) =>
          fc.tuple(arbRuleSet(schema), arbSignals(schema)),
        ),
        ([ruleSet, signals]) => {
          const verdict = rulePolicy(ruleSet).evaluate(signals, context);
          expect(verdict.trace.map((entry) => entry.reasonId)).toEqual(
            ruleSet.rules.map((rule) => rule.id),
          );
          expect(verdict.trace.filter((entry) => entry.fired).length).toBeLessThanOrEqual(1);
        },
      ),
      { numRuns: 200 },
    );
  });
});

describe("Property 2: Equal-signals label blindness", () => {
  it("extra member metadata cannot change a RulePolicy verdict", () => {
    fc.assert(
      fc.property(
        arbSignalSchema().chain((schema) =>
          fc.tuple(
            arbRuleSet(schema),
            arbSignals(schema),
            fc.constantFrom("villager" as const, "monster" as const),
            fc.constantFrom("alpha-strategy", "beta-strategy", "neutral"),
          ),
        ),
        ([ruleSet, signals, kind, strategyId]) => {
          const firstMember = { id: "first", kind, strategyId, signals };
          const secondMember = {
            id: "second",
            kind: kind === "villager" ? ("monster" as const) : ("villager" as const),
            strategyId: "different-strategy",
            signals,
          };
          const policy = rulePolicy(ruleSet);

          expect(policy.evaluate(firstMember.signals, context)).toEqual(
            policy.evaluate(secondMember.signals, context),
          );
        },
      ),
      { numRuns: 200 },
    );
  });
});
