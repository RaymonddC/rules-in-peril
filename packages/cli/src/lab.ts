import * as fs from "node:fs";
import * as path from "node:path";
import {
  formatArenaTrace,
  parseRules,
  rulePolicy,
  runArenaRound,
  shrinkPolicy,
} from "@rip/core";
import type {
  ArenaCoverage,
  DecisionPolicy,
  Monster,
  Outcome,
  RuleSet,
  World,
} from "@rip/core";
import { resolveRulesPath } from "./paths";
import {
  isWorldId,
  STITCH_LAB,
  WARD_CIRCLE,
  type RegisteredWorld,
  type WorldId,
} from "./world-registry";

export interface RunLabInput {
  readonly worldId: WorldId;
  readonly rulesPath: string;
  readonly seed: number;
}

export interface RunLabEvidence {
  readonly worldId: WorldId;
  readonly rulesPath: string;
  readonly seed: number;
  readonly policyId: string;
  readonly policyVersion: string;
  readonly totals: {
    readonly villagers: number;
    readonly monsters: number;
    readonly walked: number;
    readonly caught: number;
    readonly villagersRejected: number;
    readonly villagersReview: number;
  };
  readonly walkerIds: readonly string[];
  readonly coverage: ArenaCoverage;
  readonly reportMarkdown: string;
}

export type RunLabResult =
  | { ok: true; evidence: RunLabEvidence }
  | { ok: false; errors: readonly string[] };

export interface ExplainMonsterInput extends RunLabInput {
  readonly monsterId: string;
}

export interface MonsterExplanation {
  readonly worldId: WorldId;
  readonly rulesPath: string;
  readonly seed: number;
  readonly monsterId: string;
  readonly strategyId: string;
  readonly stitchesBefore: number;
  readonly stitchesAfter: number;
  readonly remainingStitches: readonly string[];
  readonly blindSpotSignals: readonly string[];
  readonly oneMoreCut: readonly {
    readonly removedStitch: string;
    readonly result: "caught" | "harm-stops";
    readonly reasonId: string | null;
  }[];
  readonly summary: string;
}

export type ExplainMonsterResult =
  | { ok: true; explanation: MonsterExplanation }
  | { ok: false; errors: readonly string[] };

interface LabContext<S> {
  readonly world: World<S>;
  readonly ruleSet: RuleSet;
  readonly policy: DecisionPolicy;
  readonly rulesPath: string;
}

function validateInput(input: RunLabInput): readonly string[] {
  const errors: string[] = [];
  if (!isWorldId(input.worldId)) errors.push(`Unknown worldId "${String(input.worldId)}".`);
  if (!Number.isInteger(input.seed) || input.seed < 0 || input.seed > 0xffffffff) {
    errors.push("Seed must be an unsigned 32-bit integer.");
  }
  return errors;
}

function loadContext<S>(
  workspaceRoot: string,
  input: RunLabInput,
  registration: RegisteredWorld<S>,
): { ok: true; context: LabContext<S> } | { ok: false; errors: readonly string[] } {
  const inputErrors = validateInput(input);
  if (inputErrors.length > 0) return { ok: false, errors: inputErrors };
  if (input.worldId !== registration.id) {
    return { ok: false, errors: [`World mismatch: expected ${registration.id}.`] };
  }

  const resolved = resolveRulesPath(workspaceRoot, input.rulesPath);
  if (!resolved.ok) return resolved;

  let raw: unknown;
  try {
    raw = JSON.parse(fs.readFileSync(resolved.absolutePath, "utf8"));
  } catch (error) {
    return {
      ok: false,
      errors: [`Could not read ${resolved.relativePath}: ${error instanceof Error ? error.message : String(error)}`],
    };
  }
  const parsed = parseRules(raw, registration.signalSchema);
  if (!parsed.ok) {
    return {
      ok: false,
      errors: parsed.errors.map((error) => {
        const location = error.ruleIndex === null ? "rules" : `rule ${error.ruleIndex + 1}`;
        return `${resolved.relativePath} ${location}: ${error.message}`;
      }),
    };
  }

  const policyId = path.posix.basename(resolved.relativePath, ".json");
  return {
    ok: true,
    context: {
      world: registration.make(input.seed),
      ruleSet: parsed.ruleSet,
      policy: rulePolicy(parsed.ruleSet, policyId),
      rulesPath: resolved.relativePath,
    },
  };
}

function runTyped<S>(
  input: RunLabInput,
  context: LabContext<S>,
): RunLabEvidence {
  const round = runArenaRound(context.world, context.policy, input.seed);
  return {
    worldId: input.worldId,
    rulesPath: context.rulesPath,
    seed: input.seed,
    policyId: round.policy.id,
    policyVersion: round.policy.version,
    totals: {
      villagers: round.report.totals.villagers,
      monsters: round.report.totals.monsters,
      walked: round.report.totals.walked,
      caught: round.report.totals.caught,
      villagersRejected: round.report.byOutcome.reject.villagers,
      villagersReview: round.report.byOutcome.review.villagers,
    },
    walkerIds: round.report.walkers.map((walker) => walker.monsterId),
    coverage: round.coverage,
    reportMarkdown: formatArenaTrace({ seed: input.seed, rounds: [round] }),
  };
}

export function runLab(workspaceRoot: string, input: RunLabInput): RunLabResult {
  if (input.worldId === "stitch-lab") {
    const loaded = loadContext(workspaceRoot, input, STITCH_LAB);
    return loaded.ok ? { ok: true, evidence: runTyped(input, loaded.context) } : loaded;
  }
  if (input.worldId === "ward-circle") {
    const loaded = loadContext(workspaceRoot, input, WARD_CIRCLE);
    return loaded.ok ? { ok: true, evidence: runTyped(input, loaded.context) } : loaded;
  }
  return { ok: false, errors: [`Unknown worldId "${String(input.worldId)}".`] };
}

function firstCatch(
  policy: DecisionPolicy,
  records: readonly Readonly<Record<string, string | number | boolean>>[],
): { outcome: Outcome; reasonId: string | null } | null {
  const previousOutcomes: Outcome[] = [];
  for (let recordIndex = 0; recordIndex < records.length; recordIndex++) {
    const verdict = policy.evaluate(records[recordIndex]!, {
      recordIndex,
      previousOutcomes: previousOutcomes.slice(),
    });
    previousOutcomes.push(verdict.outcome);
    if (verdict.outcome !== "approve") {
      return { outcome: verdict.outcome, reasonId: verdict.reasonId };
    }
  }
  return null;
}

function explainTyped<S>(
  input: ExplainMonsterInput,
  context: LabContext<S>,
): ExplainMonsterResult {
  const round = runArenaRound(context.world, context.policy, input.seed);
  const walkerIds = new Set(round.report.walkers.map((walker) => walker.monsterId));
  const member = context.world.members.find((candidate) => candidate.id === input.monsterId);
  if (!member || member.kind !== "monster") {
    return { ok: false, errors: [`Monster "${input.monsterId}" does not exist in this world.`] };
  }
  if (!walkerIds.has(member.id)) {
    return { ok: false, errors: [`Monster "${input.monsterId}" does not walk under these exact inputs.`] };
  }

  const monster = member as Monster<S>;
  const shrunk = shrinkPolicy(context.world, monster, context.policy);
  const oneMoreCut = shrunk.stitches.map((stitch, index) => {
    const remaining = [
      ...shrunk.stitches.slice(0, index),
      ...shrunk.stitches.slice(index + 1),
    ];
    const records = context.world.records(remaining);
    const caught = firstCatch(context.policy, records);
    return {
      removedStitch: context.world.stitchLabel(stitch),
      result: caught ? "caught" as const : "harm-stops" as const,
      reasonId: caught?.reasonId ?? null,
    };
  });

  const blind = shrunk.blindSpot.length > 0 ? shrunk.blindSpot.join(", ") : "none";
  return {
    ok: true,
    explanation: {
      worldId: input.worldId,
      rulesPath: context.rulesPath,
      seed: input.seed,
      monsterId: monster.id,
      strategyId: monster.strategyId,
      stitchesBefore: monster.stitches.length,
      stitchesAfter: shrunk.stitches.length,
      remainingStitches: shrunk.stitches.map((stitch) => context.world.stitchLabel(stitch)),
      blindSpotSignals: shrunk.blindSpot,
      oneMoreCut,
      summary: `Monster ${monster.id}: the smallest found by the search has ${shrunk.stitches.length} stitches. Blind spot: ${blind}.`,
    },
  };
}

export function explainMonster(
  workspaceRoot: string,
  input: ExplainMonsterInput,
): ExplainMonsterResult {
  if (input.worldId === "stitch-lab") {
    const loaded = loadContext(workspaceRoot, input, STITCH_LAB);
    return loaded.ok ? explainTyped(input, loaded.context) : loaded;
  }
  if (input.worldId === "ward-circle") {
    const loaded = loadContext(workspaceRoot, input, WARD_CIRCLE);
    return loaded.ok ? explainTyped(input, loaded.context) : loaded;
  }
  return { ok: false, errors: [`Unknown worldId "${String(input.worldId)}".`] };
}
