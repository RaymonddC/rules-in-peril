import { describe, expect, it } from "vitest";
import type { DecisionPolicy, PolicyContext, PolicyVerdict } from "../policy/types";
import { rulePolicy } from "../policy/rule-policy";
import { parseRules } from "../rules/parse";
import type { Signals } from "../rules/types";
import type { Member, World } from "../world/types";
import { makeArenaTrace, runArenaRound, runPolicyWorld } from "./run-policy-world";

interface TestStitch {
  readonly signals: Signals;
}

function tinyWorld(): World<TestStitch> {
  const members: Member<TestStitch>[] = [
    { id: "v0", kind: "villager", records: [{ score: 50, flagged: false, zone: "local" }] },
    { id: "v1", kind: "villager", records: [{ score: 10, flagged: false, zone: "local" }] },
    {
      id: "m0",
      kind: "monster",
      strategyId: "red",
      stitches: [{ signals: { score: 80, flagged: true, zone: "local" } }],
      records: [{ score: 80, flagged: true, zone: "local" }],
    },
    {
      id: "m1",
      kind: "monster",
      strategyId: "red",
      stitches: [{ signals: { score: 80, flagged: false, zone: "local" } }],
      records: [{ score: 80, flagged: false, zone: "local" }],
    },
    {
      id: "m2",
      kind: "monster",
      strategyId: "blue",
      stitches: [
        { signals: { score: 80, flagged: false, zone: "local" } },
        { signals: { score: 80, flagged: true, zone: "local" } },
      ],
      records: [
        { score: 80, flagged: false, zone: "local" },
        { score: 80, flagged: true, zone: "local" },
      ],
    },
  ];

  return {
    schema: {
      score: { kind: "number" },
      flagged: { kind: "boolean" },
      zone: { kind: "enum", values: ["local", "remote"] },
    },
    members,
    records(stitches) {
      return stitches.map((stitch) => stitch.signals);
    },
    harmDone() {
      return true;
    },
    stitchLabel() {
      return "neutral stitch";
    },
    signalsChanged() {
      return ["score", "flagged", "zone"];
    },
  };
}

function baselinePolicy() {
  const parsed = parseRules(
    {
      rules: [
        { id: "low-score", when: { signal: "score", op: "<", value: 20 }, then: "review" },
        { id: "flagged", when: { signal: "flagged", op: "=", value: true }, then: "reject" },
      ],
    },
    tinyWorld().schema,
  );
  if (!parsed.ok) throw new Error("setup");
  return rulePolicy(parsed.ruleSet, "baseline");
}

describe("runArenaRound", () => {
  it("reports exact reason, signal and strategy coverage", () => {
    const round = runArenaRound(tinyWorld(), baselinePolicy(), 1818);

    expect(round.coverage.reasons).toEqual([
      { reasonId: "low-score", reachedRecords: 6, firedRecords: 1 },
      { reasonId: "flagged", reachedRecords: 5, firedRecords: 2 },
    ]);
    expect(round.coverage.signals).toEqual([
      { signal: "flagged", read: true },
      { signal: "score", read: true },
      { signal: "zone", read: false },
    ]);
    expect(round.coverage.strategies).toEqual([
      { strategyId: "red", generated: 2, caught: 1, walked: 1 },
      { strategyId: "blue", generated: 1, caught: 1, walked: 0 },
    ]);
    expect(round.report.totals.walked).toBe(1);
    expect(round.deltaFromBaseline).toBeNull();
  });

  it("calculates a defended-round delta and trace", () => {
    const world = tinyWorld();
    const baseline = runArenaRound(world, baselinePolicy(), 1818, 0);
    const parsed = parseRules(
      {
        rules: [
          { id: "high-score", when: { signal: "score", op: ">", value: 70 }, then: "reject" },
          { id: "low-score", when: { signal: "score", op: "<", value: 20 }, then: "review" },
          { id: "flagged", when: { signal: "flagged", op: "=", value: true }, then: "reject" },
        ],
      },
      world.schema,
    );
    if (!parsed.ok) throw new Error("setup");

    const defended = runArenaRound(
      world,
      rulePolicy(parsed.ruleSet, "ward-high-score"),
      1818,
      1,
      baseline,
    );
    const trace = makeArenaTrace(baseline, defended);

    expect(defended.report.totals.walked).toBe(0);
    expect(defended.deltaFromBaseline).toEqual({
      walkers: -1,
      villagersRejected: 0,
      villagersReview: 0,
    });
    expect(trace.seed).toBe(1818);
    expect(trace.rounds.map((round) => round.round)).toEqual([0, 1]);
  });

  it("passes prior outcomes to each record in order", () => {
    const seenContexts: PolicyContext[] = [];
    const sequentialPolicy: DecisionPolicy = {
      id: "sequence-test",
      version: "sequence-v1",
      reasonIds: ["after-approve"],
      readSignals: [],
      evaluate(_signals, context): PolicyVerdict {
        seenContexts.push(context);
        const fired = context.recordIndex === 1 && context.previousOutcomes[0] === "approve";
        return {
          outcome: fired ? "reject" : "approve",
          ruleId: fired ? "after-approve" : null,
          reasonId: fired ? "after-approve" : null,
          trace: [{ reasonId: "after-approve", reached: true, fired }],
        };
      },
    };

    const world = tinyWorld();
    runPolicyWorld(
      { ...world, members: [world.members.find((member) => member.id === "m2")!] },
      sequentialPolicy,
      1,
    );

    expect(seenContexts).toEqual([
      { recordIndex: 0, previousOutcomes: [] },
      { recordIndex: 1, previousOutcomes: ["approve"] },
    ]);
  });

  it("rejects a defended round or trace with a different seed", () => {
    const baseline = runArenaRound(tinyWorld(), baselinePolicy(), 1);
    expect(() => runArenaRound(tinyWorld(), baselinePolicy(), 2, 1, baseline)).toThrow(/same seed/);

    const other = runArenaRound(tinyWorld(), baselinePolicy(), 2);
    expect(() => makeArenaTrace(baseline, other)).toThrow(/same seed/);
  });
});
