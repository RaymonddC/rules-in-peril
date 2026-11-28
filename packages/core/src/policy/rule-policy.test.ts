import { describe, expect, it } from "vitest";
import type { RuleSet, Signals } from "../rules/types";
import { rulePolicy } from "./rule-policy";

const context = { recordIndex: 0, previousOutcomes: [] } as const;

const rules: RuleSet = {
  rules: [
    { id: "low-score", when: { signal: "score", op: "<", value: 40 }, then: "reject" },
    { id: "flagged", when: { signal: "flagged", op: "=", value: true }, then: "review" },
    { id: "remote", when: { signal: "zone", op: "=", value: "remote" }, then: "review" },
  ],
};

describe("rulePolicy", () => {
  it("traces an early match and marks lower rules unreached", () => {
    const policy = rulePolicy(rules, "starter");
    const verdict = policy.evaluate(
      { score: 20, flagged: true, zone: "remote" },
      context,
    );

    expect(verdict).toEqual({
      outcome: "reject",
      ruleId: "low-score",
      reasonId: "low-score",
      trace: [
        { reasonId: "low-score", reached: true, fired: true },
        { reasonId: "flagged", reached: false, fired: false },
        { reasonId: "remote", reached: false, fired: false },
      ],
    });
  });

  it("traces each reason when the policy approves by default", () => {
    const policy = rulePolicy(rules);
    const verdict = policy.evaluate(
      { score: 80, flagged: false, zone: "local" },
      context,
    );

    expect(verdict.outcome).toBe("approve");
    expect(verdict.ruleId).toBeNull();
    expect(verdict.reasonId).toBeNull();
    expect(verdict.trace).toEqual(
      rules.rules.map((rule) => ({
        reasonId: rule.id,
        reached: true,
        fired: false,
      })),
    );
  });

  it("publishes stable reasons, read signals and content version", () => {
    const first = rulePolicy(rules, "first-id");
    const second = rulePolicy(
      { rules: rules.rules.map((rule) => ({ ...rule })) },
      "another-id",
    );

    expect(first.reasonIds).toEqual(["low-score", "flagged", "remote"]);
    expect(first.readSignals).toEqual(["flagged", "score", "zone"]);
    expect(first.version).toMatch(/^rules-[0-9a-f]{8}$/);
    expect(first.version).toBe(second.version);
  });

  it("changes version when policy content changes", () => {
    const changed: RuleSet = {
      rules: [
        ...rules.rules.slice(0, 2),
        { id: "remote", when: { signal: "zone", op: "=", value: "remote" }, then: "reject" },
      ],
    };
    expect(rulePolicy(changed).version).not.toBe(rulePolicy(rules).version);
  });

  it("rejects duplicate reason ids", () => {
    const duplicate: RuleSet = {
      rules: [
        { id: "same", when: { signal: "score", op: "<", value: 40 }, then: "reject" },
        { id: "same", when: { signal: "flagged", op: "=", value: true }, then: "review" },
      ],
    };
    expect(() => rulePolicy(duplicate)).toThrow(/reason id "same" is duplicated/);
  });

  it("does not change its verdict when non-signal member data changes", () => {
    const policy = rulePolicy(rules);
    const signals: Signals = { score: 50, flagged: true, zone: "local" };
    const villager = { id: "v1", kind: "villager", signals } as const;
    const monster = { id: "m9", kind: "monster", strategyId: "test", signals } as const;

    expect(policy.evaluate(villager.signals, context)).toEqual(
      policy.evaluate(monster.signals, context),
    );
  });
});
