import * as fs from "node:fs";
import * as path from "node:path";
import { parseCryptEntry, parseRules, rulePolicy } from "@rip/core";
import type { CryptEntryV1, DecisionPolicy, Outcome } from "@rip/core";
import { resolveInside, resolveRulesPath } from "./paths";
import { parseStitches } from "./world-codecs";
import { STITCH_LAB, WARD_CIRCLE, type RegisteredWorld, type WorldId } from "./world-registry";

export interface CryptReplayItem {
  readonly id: string;
  readonly worldId: WorldId;
  readonly strategyId: string;
  readonly rulesPath: string;
  readonly outcome: "reject" | "review" | "approve";
  readonly reasonId: string | null;
  readonly status: "caught" | "rose";
}

export interface CryptReplayResult {
  readonly entries: readonly CryptReplayItem[];
  readonly caught: number;
  readonly rose: number;
}

export type CryptResult =
  | { ok: true; replay: CryptReplayResult }
  | { ok: false; errors: readonly string[] };

function jsonFiles(workspaceRoot: string, directory: "rules" | "crypt"): string[] {
  const absolute = path.resolve(workspaceRoot, directory);
  if (!fs.existsSync(absolute)) return [];
  return fs.readdirSync(absolute, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
    .map((entry) => `${directory}/${entry.name}`)
    .sort((a, b) => a.localeCompare(b, "en"));
}

export function discoverCryptPaths(workspaceRoot: string): readonly string[] {
  return jsonFiles(workspaceRoot, "crypt");
}

export function discoverRulePaths(workspaceRoot: string): readonly string[] {
  return jsonFiles(workspaceRoot, "rules");
}

function loadEntries(
  workspaceRoot: string,
): { ok: true; entries: readonly CryptEntryV1[] } | { ok: false; errors: readonly string[] } {
  const parsedEntries: CryptEntryV1[] = [];
  const errors: string[] = [];
  for (const relativePath of discoverCryptPaths(workspaceRoot)) {
    const resolved = resolveInside(workspaceRoot, relativePath, "crypt");
    if (!resolved.ok) {
      errors.push(...resolved.errors.map((error) => `${relativePath}: ${error}`));
      continue;
    }
    try {
      const input = JSON.parse(fs.readFileSync(resolved.absolutePath, "utf8"));
      const parsed = parseCryptEntry(input);
      if (!parsed.ok) {
        errors.push(...parsed.errors.map((error) => `${relativePath}: ${error}`));
      } else {
        parsedEntries.push(parsed.entry);
      }
    } catch (error) {
      errors.push(`${relativePath}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  const ids = new Set<string>();
  for (const entry of parsedEntries) {
    if (ids.has(entry.id)) errors.push(`Duplicate crypt id "${entry.id}".`);
    ids.add(entry.id);
  }
  return errors.length > 0 ? { ok: false, errors } : { ok: true, entries: parsedEntries };
}

function loadPolicy(
  workspaceRoot: string,
  entry: CryptEntryV1,
  registration: RegisteredWorld<unknown>,
): { ok: true; policy: DecisionPolicy } | { ok: false; errors: readonly string[] } {
  const resolved = resolveRulesPath(workspaceRoot, entry.rulesPath);
  if (!resolved.ok) return resolved;
  try {
    const raw = JSON.parse(fs.readFileSync(resolved.absolutePath, "utf8"));
    const parsed = parseRules(raw, registration.signalSchema);
    if (!parsed.ok) {
      return {
        ok: false,
        errors: parsed.errors.map((error) => `${entry.rulesPath}: ${error.message}`),
      };
    }
    const policyId = path.posix.basename(entry.rulesPath, ".json");
    return { ok: true, policy: rulePolicy(parsed.ruleSet, policyId) };
  } catch (error) {
    return {
      ok: false,
      errors: [`${entry.rulesPath}: ${error instanceof Error ? error.message : String(error)}`],
    };
  }
}

export function classifyCryptRecords(
  records: readonly Readonly<Record<string, string | number | boolean>>[],
  policy: DecisionPolicy,
  harmDone: boolean,
): Pick<CryptReplayItem, "outcome" | "reasonId" | "status"> {
  const previousOutcomes: Outcome[] = [];
  let outcome: Outcome = "approve";
  let reasonId: string | null = null;
  for (let recordIndex = 0; recordIndex < records.length; recordIndex++) {
    const verdict = policy.evaluate(records[recordIndex]!, {
      recordIndex,
      previousOutcomes: previousOutcomes.slice(),
    });
    previousOutcomes.push(verdict.outcome);
    if (outcome === "approve" && verdict.outcome !== "approve") {
      outcome = verdict.outcome;
      reasonId = verdict.reasonId;
    }
  }
  return {
    outcome,
    reasonId,
    status: outcome === "approve" && harmDone ? "rose" : "caught",
  };
}

function replayTyped<S>(
  workspaceRoot: string,
  entry: CryptEntryV1,
  registration: RegisteredWorld<S>,
): { ok: true; item: CryptReplayItem } | { ok: false; errors: readonly string[] } {
  const stitches = parseStitches(entry.stitches, registration.stitchSchema);
  if (!stitches.ok) return stitches;
  const policyResult = loadPolicy(
    workspaceRoot,
    entry,
    registration as unknown as RegisteredWorld<unknown>,
  );
  if (!policyResult.ok) return policyResult;

  const world = registration.make(entry.seed);
  const records = world.records(stitches.stitches);
  const classification = classifyCryptRecords(
    records,
    policyResult.policy,
    world.harmDone(records),
  );
  return {
    ok: true,
    item: {
      id: entry.id,
      worldId: entry.worldId,
      strategyId: entry.strategyId,
      rulesPath: entry.rulesPath,
      ...classification,
    },
  };
}

export function replayCrypt(workspaceRoot: string): CryptResult {
  const loaded = loadEntries(workspaceRoot);
  if (!loaded.ok) return loaded;
  const items: CryptReplayItem[] = [];
  const errors: string[] = [];
  for (const entry of loaded.entries) {
    const result = entry.worldId === "stitch-lab"
      ? replayTyped(workspaceRoot, entry, STITCH_LAB)
      : replayTyped(workspaceRoot, entry, WARD_CIRCLE);
    if (!result.ok) errors.push(...result.errors.map((error) => `${entry.id}: ${error}`));
    else items.push(result.item);
  }
  if (errors.length > 0) return { ok: false, errors };
  const rose = items.filter((item) => item.status === "rose").length;
  return {
    ok: true,
    replay: { entries: items, caught: items.length - rose, rose },
  };
}
