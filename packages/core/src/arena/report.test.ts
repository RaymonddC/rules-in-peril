import { describe, expect, it } from "vitest";
import { evaluateDefenses } from "../defense/evaluate-defenses";
import { rulePolicy } from "../policy/rule-policy";
import { parseRules } from "../rules/parse";
import { makeTestWorld, TEST_SCHEMA } from "../world/test-world";
import { makeArenaTrace, runArenaRound } from "./run-policy-world";
import { formatArenaTrace } from "./report";

function evidence() {
  const world = makeTestWorld(1818, 8, 6);
  const parsed = parseRules(
    {
      rules: [
        { id: "flagged", when: { signal: "flagged", op: "=", value: true }, then: "reject" },
      ],
    },
    TEST_SCHEMA,
  );
  if (!parsed.ok) throw new Error("setup");
  const baseline = runArenaRound(
    world,
    rulePolicy(parsed.ruleSet, "baseline"),
    1818,
  );
  const defenses = evaluateDefenses(world, baseline, parsed.ruleSet, [
    {
      id: "ward-score",
      label: "Review high scores",
      rule: {
        id: "high-score-review",
        when: { signal: "score", op: ">", value: 70 },
        then: "review",
      },
    },
  ]);
  const trace = makeArenaTrace(baseline, defenses[0]!.round);
  return { trace, defenses };
}

describe("formatArenaTrace", () => {
  it("formats baseline, coverage, Wards and defended delta", () => {
    const { trace, defenses } = evidence();
    const markdown = formatArenaTrace(trace, defenses);

    expect(markdown).toContain("# RIP Night Watch");
    expect(markdown).toContain("## Night Watch 1 — baseline");
    expect(markdown).toContain("### Policy coverage");
    expect(markdown).toContain("### Signal coverage");
    expect(markdown).toContain("### Attack-strategy coverage");
    expect(markdown).toContain("## Wards — candidate policy defenses");
    expect(markdown).toContain("ward-score: Review high scores");
    expect(markdown).toContain("Δ rejected");
    expect(markdown).toContain("Δ review");
    expect(markdown).toContain("zero residual walkers");
    expect(markdown).not.toContain("Frontier · complete");
    expect(markdown).toContain("## Night Watch 2 — ward:ward-score");
    expect(markdown).toContain("### Change from baseline");
    expect(markdown).toContain("does not prove the policy safe");
  });

  it("is byte-equivalent for the same evidence and contains no dates or paths", () => {
    const first = evidence();
    const second = evidence();
    const a = formatArenaTrace(first.trace, first.defenses);
    const b = formatArenaTrace(second.trace, second.defenses);

    expect(a).toBe(b);
    expect(a).not.toMatch(/\d{4}-\d{2}-\d{2}/);
    expect(a).not.toMatch(/[A-Z]:\\/);
    expect(a).not.toMatch(/\/Users\//);
  });
});
