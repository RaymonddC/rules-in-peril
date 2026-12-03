import { describe, expect, it } from "vitest";
import { parseCryptEntry } from "@rip/core";
import { buildIgorLabRun } from "./adapter";
import { canCastWard } from "../screens/CloseGapScreen";
import { exampleRulesFile } from "./example-rules";
import { starterFintech } from "./sample-run";

describe("Igor arena adapter", () => {
  it("builds baseline coverage and keeps monster #17 first through the demo", () => {
    const result = buildIgorLabRun(
      exampleRulesFile,
      starterFintech.rules,
      1818,
      starterFintech.id,
    );
    if (!result.ok) throw new Error(result.errors.join(" "));

    expect(result.run.baselineWatch.round).toBe(0);
    expect(result.run.baselineWatch.walked).toBeGreaterThan(0);
    expect(result.run.coverage.reasons).toHaveLength(starterFintech.rules.length);
    expect(result.run.coverage.signals.find((signal) => signal.signal === "registry")?.read).toBe(false);
    expect(result.run.coverage.strategies.map((strategy) => strategy.strategyId).sort()).toEqual([
      "aged-then-bust-out",
      "borrowed-number",
      "fully-fabricated",
      "manipulated-twin",
      "piggyback",
      "ring",
    ]);
    expect(result.run.walkers[0]?.monsterId).toBe(17);
    expect(result.run.autopsies[17]?.blindSpot.signal).toBe("registry");
    expect(result.run.autopsies[17]?.oneMoreCut.map((cut) => cut.caughtBy).sort()).toEqual([
      "low-doc-score",
      "under-18",
    ]);
  });

  it("carries each Ward's Pareto evidence and deterministic second Night Watch", () => {
    const result = buildIgorLabRun(
      exampleRulesFile,
      starterFintech.rules,
      1818,
      starterFintech.id,
    );
    if (!result.ok) throw new Error(result.errors.join(" "));

    const wardB = result.run.fixes.find((fix) => fix.id === "B");
    const wardC = result.run.fixes.find((fix) => fix.id === "C");
    expect(wardB).toBeDefined();
    expect(wardB!.onParetoFrontier).toBe(true);
    expect(wardB!.complete).toBe(true);
    expect(canCastWard(wardB!, result.run.totals.villagers, result.run.totals.villagersRejected)).toBe(true);
    expect(wardB!.monstersWalk).toBe(0);
    expect(wardB!.nightWatch.round).toBe(1);
    expect(wardB!.nightWatch.walked).toBe(0);
    expect(wardB!.nightWatch.delta?.walkers).toBe(-result.run.baselineWatch.walked);
    expect(wardB!.cryptFiles.length).toBe(result.run.walkers.length);
    expect(parseCryptEntry(wardB!.cryptFiles[0]?.entry).ok).toBe(true);
    expect(wardB!.cryptFiles.find((file) => file.entry.monsterId === "m17")?.entry.caughtBy).toEqual(
      expect.objectContaining({
        policyId: "starter-fintech-ward-b",
        outcome: "review",
        reasonId: "registry-mismatch-review",
      }),
    );
    expect(wardC?.complete).toBe(false);
    expect(wardC?.monstersWalk).toBeGreaterThan(0);

    const wardA = result.run.fixes.find((fix) => fix.id === "A");
    expect(wardA).toBeDefined();
    expect(canCastWard(wardA!, result.run.totals.villagers, result.run.totals.villagersRejected)).toBe(false);
  });

  it("returns validation errors instead of unrelated sample results", () => {
    const result = buildIgorLabRun(
      {
        rules: [
          { id: "bad", when: { signal: "truthLabel", op: "=", value: "monster" }, then: "reject" },
        ],
      },
      [],
      1818,
      "custom",
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.join(" ")).toContain("truthLabel");
    }
  });
});
