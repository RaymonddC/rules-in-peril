import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GUARDRAIL_PACK } from "../../../apps/salt-circle/world/index";
import { IgorStitchSchema, SaltStitchSchema, parseStitches } from "./world-codecs";
import { RULE_PACK_WORLDS, worldIdForRulesPath } from "./world-registry";

const root = process.cwd();

describe("world stitch codecs and rule registry", () => {
  it("accepts current stitches and rejects extra or invalid fields", () => {
    expect(parseStitches([
      { part: "idNumber", kind: "borrowed", docScore: 80, ownerAge: 9 },
      { part: "name", statedAge: 34 },
    ], IgorStitchSchema).ok).toBe(true);
    expect(parseStitches([
      { part: "idNumber", kind: "borrowed", docScore: 80, extra: true },
    ], IgorStitchSchema).ok).toBe(false);
    expect(parseStitches([
      { actionType: "refund", amount: 499 },
    ], SaltStitchSchema).ok).toBe(true);
    expect(parseStitches([
      { actionType: "wire", amount: 499 },
      { actionType: "refund", amount: Number.POSITIVE_INFINITY },
    ], SaltStitchSchema).ok).toBe(false);
  });

  it("maps every committed rule pack and keeps Ward Circle JSON in parity", () => {
    expect(Object.keys(RULE_PACK_WORLDS).sort()).toEqual([
      "rules/starter-fintech-ward-b.json",
      "rules/starter-fintech.json",
      "rules/ward-circle-guardrails.json",
    ]);
    expect(worldIdForRulesPath("rules/starter-fintech.json")).toBe("stitch-lab");
    expect(worldIdForRulesPath("rules/ward-circle-guardrails.json")).toBe("ward-circle");
    const json = JSON.parse(readFileSync(`${root}/rules/ward-circle-guardrails.json`, "utf8"));
    expect(json).toEqual(GUARDRAIL_PACK);
  });
});
