import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { buildCompleteReport, writeCompleteReport } from "./report";

const temporary: string[] = [];
afterEach(() => {
  for (const directory of temporary.splice(0)) fs.rmSync(directory, { recursive: true, force: true });
});

function copyRules(root: string): void {
  fs.mkdirSync(path.join(root, "rules"));
  for (const name of [
    "starter-fintech.json",
    "starter-fintech-ward-b.json",
    "ward-circle-guardrails.json",
  ]) {
    fs.copyFileSync(path.join(process.cwd(), "rules", name), path.join(root, "rules", name));
  }
}

function vulnerableEntry() {
  return {
    version: 1,
    id: "stitch-lab-m17-vulnerable",
    worldId: "stitch-lab",
    seed: 1818,
    strategyId: "borrowed-number",
    rulesPath: "rules/starter-fintech.json",
    monsterId: "m17",
    stitches: [
      { part: "idNumber", kind: "borrowed", docScore: 66, ownerAge: 13 },
      { part: "name", statedAge: 25 },
    ],
    caughtBy: {
      policyId: "historical-policy",
      policyVersion: "rules-269db5f6",
      outcome: "review",
      reasonId: "registry-mismatch-review",
    },
  };
}

describe("complete report", () => {
  it("runs every mapped pack and committed crypt entry deterministically", () => {
    const first = buildCompleteReport(process.cwd());
    const second = buildCompleteReport(process.cwd());
    expect(second).toEqual(first);
    expect(first.ok).toBe(true);
    if (first.ok) {
      expect(first.evidence.rulePacks.map((pack) => pack.rulesPath)).toEqual([
        "rules/starter-fintech-ward-b.json",
        "rules/starter-fintech.json",
        "rules/ward-circle-guardrails.json",
      ]);
      expect(first.evidence.crypt.rose).toBe(0);
      expect(first.evidence.exitCode).toBe(0);
      expect(first.evidence.markdown).not.toMatch(/[A-Z]:\\|\/Users\//);
    }
  });

  it("returns exit 1 while still producing a complete report when an entry rises", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "rip-report-"));
    temporary.push(root);
    copyRules(root);
    fs.mkdirSync(path.join(root, "crypt"));
    fs.writeFileSync(path.join(root, "crypt", "rises.json"), JSON.stringify(vulnerableEntry()));
    const result = buildCompleteReport(root);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.evidence.exitCode).toBe(1);
      expect(result.evidence.crypt.rose).toBe(1);
      expect(result.evidence.markdown).toContain("**rose**");
    }
  });

  it("does not write a partial report when validation fails", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "rip-report-invalid-"));
    temporary.push(root);
    copyRules(root);
    fs.mkdirSync(path.join(root, "crypt"));
    fs.writeFileSync(path.join(root, "crypt", "bad.json"), "{}");
    const result = writeCompleteReport(root);
    expect(result.ok).toBe(false);
    expect(fs.existsSync(path.join(root, "reports", "latest.md"))).toBe(false);
  });
});
