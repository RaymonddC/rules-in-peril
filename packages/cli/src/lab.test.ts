import { describe, expect, it } from "vitest";
import { explainMonster, runLab } from "./lab";

const root = process.cwd();

describe("shared lab orchestration", () => {
  it("runs both worlds deterministically", () => {
    const stitchInput = {
      worldId: "stitch-lab" as const,
      rulesPath: "rules/starter-fintech.json",
      seed: 1818,
    };
    const first = runLab(root, stitchInput);
    const second = runLab(root, stitchInput);
    expect(first).toEqual(second);
    expect(first.ok).toBe(true);
    if (first.ok) {
      expect(first.evidence.totals).toEqual(expect.objectContaining({
        villagers: 880,
        monsters: 120,
        walked: 45,
        caught: 75,
      }));
      expect(first.evidence.walkerIds).toContain("m17");
    }

    const ward = runLab(root, {
      worldId: "ward-circle",
      rulesPath: "rules/ward-circle-guardrails.json",
      seed: 1818,
    });
    expect(ward.ok).toBe(true);
    if (ward.ok) expect(ward.evidence.totals.monsters).toBe(60);
  });

  it("explains the same deterministic walker", () => {
    const input = {
      worldId: "stitch-lab" as const,
      rulesPath: "rules/starter-fintech.json",
      seed: 1818,
      monsterId: "m17",
    };
    const first = explainMonster(root, input);
    const second = explainMonster(root, input);
    expect(second).toEqual(first);
    expect(first.ok).toBe(true);
    if (first.ok) {
      expect(first.explanation.stitchesAfter).toBe(2);
      expect(first.explanation.blindSpotSignals).toContain("registry");
      expect(first.explanation.summary).toContain("smallest found by the search");
    }
  });

  it("rejects unsafe paths and missing or non-walking monsters", () => {
    expect(runLab(root, {
      worldId: "stitch-lab",
      rulesPath: "../rules/starter-fintech.json",
      seed: 1818,
    }).ok).toBe(false);

    expect(explainMonster(root, {
      worldId: "stitch-lab",
      rulesPath: "rules/starter-fintech.json",
      seed: 1818,
      monsterId: "missing",
    }).ok).toBe(false);

    expect(explainMonster(root, {
      worldId: "stitch-lab",
      rulesPath: "rules/starter-fintech.json",
      seed: 1818,
      monsterId: "v0",
    }).ok).toBe(false);
  });
});
