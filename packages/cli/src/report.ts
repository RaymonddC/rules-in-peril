import * as fs from "node:fs";
import * as path from "node:path";
import { discoverRulePaths, replayCrypt, type CryptReplayResult } from "./crypt";
import { runLab, type RunLabEvidence } from "./lab";
import { worldIdForRulesPath } from "./world-registry";

export interface CompleteReportEvidence {
  readonly rulePacks: readonly RunLabEvidence[];
  readonly crypt: CryptReplayResult;
  readonly markdown: string;
  readonly exitCode: 0 | 1;
}

export type CompleteReportResult =
  | { ok: true; evidence: CompleteReportEvidence }
  | { ok: false; errors: readonly string[] };

function formatCompleteReport(
  packs: readonly RunLabEvidence[],
  crypt: CryptReplayResult,
): string {
  const lines: string[] = ["# RIP complete report", ""];
  for (const pack of packs) {
    lines.push(`## ${pack.rulesPath}`, "");
    lines.push(pack.reportMarkdown.replace(/^# RIP Night Watch\n+/, ""));
    lines.push("");
  }
  lines.push("## Crypt replay", "");
  lines.push(`Caught: **${crypt.caught}** · Rose: **${crypt.rose}**`, "");
  lines.push("| Crypt id | World | Strategy | Rules | Outcome | Reason | Status |", "|---|---|---|---|---|---|---|");
  for (const entry of crypt.entries) {
    lines.push(
      `| ${entry.id} | ${entry.worldId} | ${entry.strategyId} | ${entry.rulesPath} | ${entry.outcome} | ${entry.reasonId ?? "harm stopped"} | **${entry.status}** |`,
    );
  }
  if (crypt.entries.length === 0) {
    lines.push("| (no committed entries) | — | — | — | — | — | — |");
  }
  lines.push("");
  return lines.join("\n");
}

export function buildCompleteReport(workspaceRoot: string): CompleteReportResult {
  const errors: string[] = [];
  const rulePacks: RunLabEvidence[] = [];
  for (const rulesPath of discoverRulePaths(workspaceRoot)) {
    const worldId = worldIdForRulesPath(rulesPath);
    if (!worldId) {
      errors.push(`Rule pack ${rulesPath} is not mapped to a world.`);
      continue;
    }
    const result = runLab(workspaceRoot, { worldId, rulesPath, seed: 1818 });
    if (!result.ok) errors.push(...result.errors);
    else rulePacks.push(result.evidence);
  }
  const crypt = replayCrypt(workspaceRoot);
  if (!crypt.ok) errors.push(...crypt.errors);
  if (errors.length > 0 || !crypt.ok) return { ok: false, errors };

  const markdown = formatCompleteReport(rulePacks, crypt.replay);
  return {
    ok: true,
    evidence: {
      rulePacks,
      crypt: crypt.replay,
      markdown,
      exitCode: crypt.replay.rose > 0 ? 1 : 0,
    },
  };
}

export function writeCompleteReport(workspaceRoot: string): CompleteReportResult {
  const result = buildCompleteReport(workspaceRoot);
  if (!result.ok) return result;
  const reportsDirectory = path.resolve(workspaceRoot, "reports");
  fs.mkdirSync(reportsDirectory, { recursive: true });
  fs.writeFileSync(
    path.join(reportsDirectory, "latest.md"),
    result.evidence.markdown,
    "utf8",
  );
  return result;
}
