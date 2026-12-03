import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { replayCrypt } from "./crypt";

const temporary: string[] = [];
afterEach(() => {
  for (const directory of temporary.splice(0)) fs.rmSync(directory, { recursive: true, force: true });
});

function fixture(rulesPath = "rules/starter-fintech-ward-b.json") {
  return {
    version: 1,
    id: "stitch-lab-m17-registry-review",
    worldId: "stitch-lab",
    seed: 1818,
    strategyId: "borrowed-number",
    rulesPath,
    monsterId: "m17",
    stitches: [
      { part: "idNumber", kind: "borrowed", docScore: 66, ownerAge: 13 },
      { part: "name", statedAge: 25 },
    ],
    caughtBy: {
      policyId: "starter-fintech-ward-b",
      policyVersion: "rules-269db5f6",
      outcome: "review",
      reasonId: "registry-mismatch-review",
    },
  };
}

function workspace(entries: unknown[]): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "rip-crypt-"));
  temporary.push(root);
  fs.mkdirSync(path.join(root, "rules"));
  fs.mkdirSync(path.join(root, "crypt"));
  for (const name of ["starter-fintech.json", "starter-fintech-ward-b.json"]) {
    fs.copyFileSync(path.join(process.cwd(), "rules", name), path.join(root, "rules", name));
  }
  entries.forEach((entry, index) => {
    fs.writeFileSync(path.join(root, "crypt", `${index}.json`), JSON.stringify(entry));
  });
  return root;
}

describe("crypt replay", () => {
  it("keeps the committed entry caught and is deterministic", () => {
    const first = replayCrypt(process.cwd());
    const second = replayCrypt(process.cwd());
    expect(second).toEqual(first);
    expect(first.ok).toBe(true);
    if (first.ok) {
      expect(first.replay.caught).toBeGreaterThanOrEqual(1);
      expect(first.replay.rose).toBe(0);
    }
  });

  it("classifies the same monster as risen under the vulnerable pack", () => {
    const result = replayCrypt(workspace([fixture("rules/starter-fintech.json")]));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.replay).toEqual(expect.objectContaining({ caught: 0, rose: 1 }));
      expect(result.replay.entries[0]?.status).toBe("rose");
    }
  });

  it("fails the whole replay for invalid entries or duplicate ids", () => {
    const invalid = replayCrypt(workspace([fixture(), { nope: true }]));
    expect(invalid.ok).toBe(false);

    const duplicate = replayCrypt(workspace([fixture(), fixture()]));
    expect(duplicate.ok).toBe(false);
    if (!duplicate.ok) expect(duplicate.errors.join(" ")).toContain("Duplicate crypt id");
  });
});
