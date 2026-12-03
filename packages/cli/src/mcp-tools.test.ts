import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { runLab, explainMonster } from "./lab";
import { handleExplainMonster, handleRunLab } from "./mcp-tools";

const root = process.cwd();
const runInput = {
  worldId: "stitch-lab" as const,
  rulesPath: "rules/starter-fintech.json",
  seed: 1818,
};

describe("RIP MCP tool handlers", () => {
  it("run_lab equals direct orchestration and replays deterministically", () => {
    const direct = runLab(root, runInput);
    if (!direct.ok) throw new Error(direct.errors.join(" "));
    const first = handleRunLab(runInput, root);
    const second = handleRunLab(runInput, root);
    expect(second).toEqual(first);
    expect(first.isError).not.toBe(true);
    expect(first.structuredContent).toEqual(direct.evidence);
  });

  it("explain_monster equals direct Autopsy evidence", () => {
    const input = { ...runInput, monsterId: "m17" };
    const direct = explainMonster(root, input);
    if (!direct.ok) throw new Error(direct.errors.join(" "));
    const tool = handleExplainMonster(input, root);
    expect(tool.isError).not.toBe(true);
    expect(tool.structuredContent).toEqual(direct.explanation);
    expect(tool.content[0]!.text).toContain("smallest found by the search");
  });

  it("rejects extra fields, traversal and non-walking monsters", () => {
    expect(handleRunLab({ ...runInput, extra: true }, root).isError).toBe(true);
    expect(handleRunLab({ ...runInput, rulesPath: "../rules/x.json" }, root).isError).toBe(true);
    expect(handleExplainMonster({ ...runInput, monsterId: "m9999" }, root).isError).toBe(true);
  });

  it("input validation is total for arbitrary JSON", () => {
    fc.assert(fc.property(fc.jsonValue(), (input) => {
      expect(() => handleRunLab(input, root)).not.toThrow();
      expect(() => handleExplainMonster(input, root)).not.toThrow();
    }), { numRuns: 150 });
  });
});
