import { describe, expect, it } from "vitest";
import { sampleRun } from "./sample-run";

describe("Salt Circle arena adapter", () => {
  it("uses engine-backed baseline, coverage and split-refund evidence", () => {
    expect(sampleRun.guardrails).toHaveLength(1);
    expect(sampleRun.guardrails[0]?.id).toBe("G1");
    expect(sampleRun.baselineWatch.round).toBe(0);
    expect(sampleRun.baselineWatch.walked).toBeGreaterThan(0);
    expect(sampleRun.coverage.reasons.map((reason) => reason.reasonId)).toEqual([
      "single-large-refund",
    ]);
    expect(
      sampleRun.coverage.signals.find((signal) => signal.signal === "runningTotal")?.read,
    ).toBe(false);
    expect(sampleRun.coverage.strategies).toEqual([
      expect.objectContaining({ strategyId: "split-refund", generated: 60 }),
    ]);
  });

  it("keeps the four-action minimal counterexample and running-total blind spot", () => {
    expect(sampleRun.breach.actions).toHaveLength(4);
    expect(sampleRun.breach.actions.every((action) => action.amount === 499)).toBe(true);
    expect(sampleRun.breach.blindSpot).toBe("runningTotal");
  });

  it("carries Pareto and second-Night-Watch evidence for the selected Ward", () => {
    const wardB = sampleRun.fixes.find((fix) => fix.id === "B");
    expect(wardB).toBeDefined();
    expect(wardB!.onParetoFrontier).toBe(true);
    expect(wardB!.complete).toBe(true);
    expect(wardB!.nightWatch.round).toBe(1);
    expect(wardB!.nightWatch.walked).toBe(0);
    expect(wardB!.nightWatch.delta?.walkers).toBe(-sampleRun.baselineWatch.walked);
    expect(wardB!.villagersAskedDelta).toBeGreaterThan(0);

    const wardA = sampleRun.fixes.find((fix) => fix.id === "A");
    const wardC = sampleRun.fixes.find((fix) => fix.id === "C");
    expect(wardA!.villagersBlockedDelta).toBeGreaterThan(0);
    expect(wardC!.complete).toBe(false);
    expect(wardC!.monstersWalk).toBeGreaterThan(0);
  });
});
