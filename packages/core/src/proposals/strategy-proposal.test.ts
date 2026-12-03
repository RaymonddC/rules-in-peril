import { describe, expect, it } from "vitest";
import { parseStrategyProposal } from "./strategy-proposal";

const valid = {
  version: 1,
  id: "mummy-ring",
  worldId: "stitch-lab",
  title: "Mummy ring",
  summary: "A synthetic aged-contact strategy that also uses a shared device.",
  harmPredicate: "The non-matching synthetic identity is approved while the shared device remains present.",
  signalsChanged: ["registry", "phoneAgeDays", "emailAgeDays", "deviceIds24h"],
  stitches: [
    { id: "made-up-name", label: "Made-up name", kind: "invented", signalsChanged: ["registry"] },
    { id: "aged-phone", label: "Aged phone", kind: "borrowed", signalsChanged: ["phoneAgeDays"] },
    { id: "aged-email", label: "Aged email", kind: "borrowed", signalsChanged: ["emailAgeDays"] },
    { id: "shared-device", label: "Shared device", kind: "borrowed", signalsChanged: ["deviceIds24h"] },
  ],
  candidateWards: [
    {
      id: "review-registry",
      label: "Review registry mismatch",
      when: { signal: "registry", op: "!=", value: "match" },
      then: "review",
      rationale: "Review the unread registry mismatch without automatically rejecting the applicant.",
    },
  ],
  requiredProperties: ["deterministic", "schema-fit", "label-blind", "harm-preserved"],
  source: { kind: "example" },
} as const;

const signals = [
  "registry", "phoneAgeDays", "emailAgeDays", "deviceIds24h",
] as const;

describe("parseStrategyProposal", () => {
  it("accepts a strict synthetic proposal against known world signals", () => {
    const result = parseStrategyProposal(valid, signals);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.proposal.id).toBe("mummy-ring");
  });

  it("rejects metadata as a policy signal and unknown world signals", () => {
    const metadata = JSON.parse(JSON.stringify(valid)) as typeof valid;
    (metadata.signalsChanged as unknown as string[]).push("truthLabel");
    expect(parseStrategyProposal(metadata, [...signals, "truthLabel"]).ok).toBe(false);

    const unknown = JSON.parse(JSON.stringify(valid)) as typeof valid;
    (unknown.signalsChanged as unknown as string[]).push("vendorScore");
    expect(parseStrategyProposal(unknown, signals)).toEqual(
      expect.objectContaining({ ok: false }),
    );
  });

  it("rejects unknown keys, duplicate ids and stitch signals outside the proposal", () => {
    const extra = { ...valid, apiKey: "never" };
    expect(parseStrategyProposal(extra, signals).ok).toBe(false);

    const duplicate = JSON.parse(JSON.stringify(valid)) as typeof valid;
    (duplicate.stitches as unknown as Array<Record<string, unknown>>).push({
      ...duplicate.stitches[0],
    });
    expect(parseStrategyProposal(duplicate, signals).ok).toBe(false);

    const missingTopLevel = JSON.parse(JSON.stringify(valid)) as typeof valid;
    (missingTopLevel.stitches[0]!.signalsChanged as unknown as string[]).push("docScore");
    expect(parseStrategyProposal(missingTopLevel, [...signals, "docScore"]).ok).toBe(false);
  });

  it("requires a model name when Claude is credited", () => {
    const claude = {
      ...valid,
      source: { kind: "claude" as const },
    };
    const result = parseStrategyProposal(claude, signals);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.join(" ")).toContain("Claude model");
  });
});
