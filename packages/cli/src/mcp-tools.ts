import { ExplainMonsterInputSchema, RunLabInputSchema } from "./mcp-schemas";
import { explainMonster, runLab } from "./lab";

export interface RipToolResult {
  [key: string]: unknown;
  content: Array<{ type: "text"; text: string }>;
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
}

function errorResult(errors: readonly string[]): RipToolResult {
  return {
    content: [{ type: "text", text: `RIP tool error:\n${errors.map((error) => `- ${error}`).join("\n")}` }],
    isError: true,
  };
}

export function handleRunLab(
  input: unknown,
  workspaceRoot = process.cwd(),
): RipToolResult {
  const checked = RunLabInputSchema.safeParse(input);
  if (!checked.success) {
    return errorResult(checked.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`));
  }
  const result = runLab(workspaceRoot, checked.data);
  if (!result.ok) return errorResult(result.errors);
  const evidence = result.evidence;
  return {
    content: [{
      type: "text",
      text: [
        `Night Watch: ${evidence.worldId}`,
        `Rules: ${evidence.rulesPath}`,
        `Seed: ${evidence.seed}`,
        `Monsters: ${evidence.totals.monsters} · caught ${evidence.totals.caught} · walked ${evidence.totals.walked}`,
        `Villagers: ${evidence.totals.villagers} · rejected ${evidence.totals.villagersRejected} · review ${evidence.totals.villagersReview}`,
        `Walkers: ${evidence.walkerIds.join(", ") || "none"}`,
        "Coverage is evidence of what ran, not proof of safety or completeness.",
      ].join("\n"),
    }],
    structuredContent: evidence as unknown as Record<string, unknown>,
  };
}

export function handleExplainMonster(
  input: unknown,
  workspaceRoot = process.cwd(),
): RipToolResult {
  const checked = ExplainMonsterInputSchema.safeParse(input);
  if (!checked.success) {
    return errorResult(checked.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`));
  }
  const result = explainMonster(workspaceRoot, checked.data);
  if (!result.ok) return errorResult(result.errors);
  const explanation = result.explanation;
  return {
    content: [{
      type: "text",
      text: [
        explanation.summary,
        `Strategy: ${explanation.strategyId}`,
        `Stitches: ${explanation.stitchesBefore} → ${explanation.stitchesAfter}`,
        `Remaining: ${explanation.remainingStitches.join("; ")}`,
        `Blind spots: ${explanation.blindSpotSignals.join(", ") || "none"}`,
      ].join("\n"),
    }],
    structuredContent: explanation as unknown as Record<string, unknown>,
  };
}
