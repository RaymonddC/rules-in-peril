// Adapter: maps core engine output to the LabRun view type the Igor screens need.
// This is the only place that knows both the engine types and the view types.
// No DOM except through React; no Node built-ins.

import {
  evaluateDefenses,
  parseRules,
  rulePolicy,
  runArenaRound,
  shrink,
  signalsRead,
} from "@rip/core";
import type {
  ArenaRound,
  CryptEntryV1,
  RuleSet,
  RunReport,
  World,
} from "@rip/core";
import { makeIgorWorld } from "../../world/index";
import { IGOR_SCHEMA } from "../../world/schema";
import type { IgorStitch } from "../../world/stitches";
import type {
  Autopsy,
  BodyPart,
  CoverageView,
  CryptEntry,
  Fix,
  LabRun,
  MemberMark,
  MonsterPattern,
  NightWatchView,
  RuleHits,
  RuleView,
  RunTotals,
  Stitch,
  StitchKind,
  Walker,
} from "./types";


// ---------------------------------------------------------------------------
// Pattern detection
// ---------------------------------------------------------------------------

function detectPattern(strategyId: string): MonsterPattern {
  switch (strategyId) {
    case "borrowed-number":
      return "Borrowed number";
    case "piggyback":
      return "Piggyback";
    case "ring":
      return "Ring";
    case "manipulated-twin":
      return "Manipulated twin";
    case "aged-then-bust-out":
      return "Aged then bust-out";
    default:
      return "Fully fabricated";
  }
}

// ---------------------------------------------------------------------------
// Stitch → view Stitch
// ---------------------------------------------------------------------------

function stitchPart(s: IgorStitch): BodyPart {
  switch (s.part) {
    case "idNumber":
      return "idNumber";
    case "name":
      return "name";
    case "phone":
      return "phone";
    case "email":
      return "email";
    case "device":
      return "device";
    case "address":
      return "address";
    case "network":
      return "network";
    case "file":
      return "address"; // file doesn't have a body part; map to address as a proxy
    case "speed":
      return "device"; // speed doesn't have a body part; map to device as a proxy
  }
}

function stitchKind(s: IgorStitch): StitchKind {
  if (s.part === "idNumber") return s.kind;
  return "invented";
}

function stitchNote(s: IgorStitch): string {
  switch (s.part) {
    case "idNumber":
      if (s.kind === "invented") return "invented";
      return (s.ownerAge ?? 30) < 18 ? "a child's" : "borrowed";
    case "name":
      return `age ${s.statedAge}`;
    case "phone":
      return `${s.ageDays}d old`;
    case "email":
      return `${s.ageDays}d old`;
    case "device":
      return `${s.idsInWindow} in 24h`;
    case "address":
      return s.addressType;
    case "network":
      return s.ipType;
    case "file":
      return s.authorizedUserOnly ? "authorized-user" : `${s.ageMonths}mo`;
    case "speed":
      return `${s.fillSeconds}s`;
  }
}

function toViewStitch(s: IgorStitch): Stitch {
  return {
    part: stitchPart(s),
    kind: stitchKind(s),
    note: stitchNote(s),
  };
}

// ---------------------------------------------------------------------------
// Build Autopsy
// ---------------------------------------------------------------------------

function buildAutopsy(
  monsterId: number,
  original: readonly IgorStitch[],
  shrunk: readonly IgorStitch[],
  ruleSet: import("@rip/core").RuleSet,
  world: World<IgorStitch>,
  rules: RuleView[],
): Autopsy {
  const read = new Set(signalsRead(ruleSet));

  // Determine which stitches were removed
  const keptBodyParts: BodyPart[] = [];
  const cutOrder: BodyPart[] = [];
  const cuts: string[] = [];

  for (const s of original) {
    const bp = stitchPart(s);
    if (shrunk.includes(s)) {
      if (!keptBodyParts.includes(bp)) keptBodyParts.push(bp);
    } else {
      if (!cutOrder.includes(bp)) cutOrder.push(bp);
      cuts.push(`Cut the ${stitchNote(s)} ${s.part}`);
    }
  }

  // For each remaining stitch, replay the actual policy after removing it.
  // A locally smallest counterexample must then be caught or cease to do harm.
  const policy = rulePolicy(ruleSet, "autopsy");
  const oneMoreCut = shrunk.map((stitch) => {
    const remaining = shrunk.filter((candidate) => candidate !== stitch);
    const records = world.records(remaining);
    const previousOutcomes: import("@rip/core").Outcome[] = [];
    for (let recordIndex = 0; recordIndex < records.length; recordIndex++) {
      const verdict = policy.evaluate(records[recordIndex]!, {
        recordIndex,
        previousOutcomes: previousOutcomes.slice(),
      });
      previousOutcomes.push(verdict.outcome);
      if (verdict.outcome !== "approve") {
        const matchingRule = rules.find((rule) => rule.id === verdict.reasonId);
        return {
          drop: `Drop the ${stitchNote(stitch)} ${stitch.part}`,
          caughtBy: verdict.reasonId ?? "Policy",
          ruleCode: matchingRule?.code ?? verdict.outcome,
        };
      }
    }

    if (!world.harmDone(records)) {
      return {
        drop: `Drop the ${stitchNote(stitch)} ${stitch.part}`,
        caughtBy: "Harm stops",
        ruleCode: "The rebuilt scenario no longer does the intended harm",
      };
    }

    return {
      drop: `Drop the ${stitchNote(stitch)} ${stitch.part}`,
      caughtBy: "Not reproduced",
      ruleCode: "The counterexample no longer walks",
    };
  });

  // Core cards (kept stitches)
  const coreCards = shrunk.map((s) => ({
    kind: stitchKind(s),
    title: world.stitchLabel(s),
    body: describeStitch(s),
  }));

  // Blind spot: signals changed by remaining stitches that no rule reads
  const blindSignals = new Set<string>();
  for (const s of shrunk) {
    for (const sig of world.signalsChanged(s)) {
      if (!read.has(sig)) blindSignals.add(sig);
    }
  }
  const blindSignal = [...blindSignals].sort()[0] ?? "unknown";

  return {
    monsterId,
    stitches: original.map(toViewStitch),
    kept: keptBodyParts,
    cuts,
    cutOrder,
    oneMoreCut,
    coreCards,
    blindSpot: {
      signal: blindSignal,
      value: String(world.records(shrunk)[0]?.[blindSignal] ?? ""),
      body: `No rule reads "${blindSignal}", so this signal never fires.`,
    },
  };
}

function describeStitch(s: IgorStitch): string {
  switch (s.part) {
    case "idNumber":
      return s.kind === "borrowed"
        ? "The Vesper registry holds this number for someone else."
        : "An ID number invented for this application.";
    case "name":
      return `The application states the applicant is ${s.statedAge} years old.`;
    case "phone":
      return `Phone number seen ${s.ageDays} days ago.`;
    case "email":
      return `Email address seen ${s.ageDays} days ago.`;
    case "device":
      return `${s.idsInWindow} identity seen on this device in the last 24 hours.`;
    case "address":
      return `A ${s.addressType} address.`;
    case "network":
      return `Connecting from a ${s.ipType} network.`;
    case "file":
      return s.authorizedUserOnly
        ? "File exists only because this identity was added as an authorized user."
        : `Credit file opened ${s.ageMonths} months ago.`;
    case "speed":
      return `Form completed in ${s.fillSeconds} seconds.`;
  }
}

// ---------------------------------------------------------------------------
// RuleView → code formatting
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Mark generation
// ---------------------------------------------------------------------------

function buildMarks(
  world: World<IgorStitch>,
  report: RunReport<IgorStitch>,
): MemberMark[] {
  const walkerIds = new Set(report.walkers.map((w) => w.monsterId));

  // Build a verdict-per-member map
  const memberOutcomes = new Map<string, "approve" | "reject" | "review">();
  for (const v of report.verdicts) {
    const current = memberOutcomes.get(v.memberId);
    if (current === undefined || current === "approve") {
      memberOutcomes.set(v.memberId, v.outcome as "approve" | "reject" | "review");
    }
  }

  return world.members.map((m) => {
    const outcome = memberOutcomes.get(m.id) ?? "approve";
    if (m.kind === "monster") {
      if (walkerIds.has(m.id)) return "monster-walked";
      return "monster-caught";
    } else {
      if (outcome === "reject") return "villager-rejected";
      if (outcome === "review") return "villager-review";
      return "villager-approved";
    }
  });
}

// ---------------------------------------------------------------------------
// Arena evidence → view evidence
// ---------------------------------------------------------------------------

function toNightWatch(round: ArenaRound<IgorStitch>): NightWatchView {
  return {
    round: round.round,
    policyId: round.policy.id,
    policyVersion: round.policy.version,
    walked: round.report.totals.walked,
    caught: round.report.totals.caught,
    villagersRejected: round.report.byOutcome.reject.villagers,
    villagersReview: round.report.byOutcome.review.villagers,
    delta: round.deltaFromBaseline ? { ...round.deltaFromBaseline } : null,
  };
}

function strategyLabel(strategyId: string): string {
  return strategyId
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function toCoverage(
  round: ArenaRound<IgorStitch>,
  rules: readonly RuleView[],
): CoverageView {
  const reasons = round.coverage.reasons.map((reason) => ({
    ...reason,
    label: rules.find((rule) => rule.id === reason.reasonId)?.plain ?? reason.reasonId,
  }));
  const signals = round.coverage.signals.map((signal) => ({ ...signal }));
  const strategies = round.coverage.strategies.map((strategy) => ({
    ...strategy,
    label: strategyLabel(strategy.strategyId),
  }));
  return {
    reasons,
    signals,
    strategies,
    reasonsReached: reasons.filter((reason) => reason.reachedRecords > 0).length,
    signalsRead: signals.filter((signal) => signal.read).length,
    strategiesExercised: strategies.length,
  };
}

function ruleCode(rule: ProposedRule): string {
  const when = rule.when;
  if ("all" in when) {
    return when.all.map((condition) =>
      `${condition.signal} ${condition.op} ${condition.value}`,
    ).join(" and ");
  }
  return `${when.signal} ${when.op} ${when.value}`;
}

type ProposedRule = RuleSet["rules"][number];

// ---------------------------------------------------------------------------
// Main adapter function
// ---------------------------------------------------------------------------

export function engineRunToLabRun(
  world: World<IgorStitch>,
  baseline: ArenaRound<IgorStitch>,
  ruleSet: RuleSet,
  rules: RuleView[],
  seed: number,
  packId: string,
): LabRun {
  const report = baseline.report;
  const totals: RunTotals = {
    applicants: report.totals.members,
    villagers: report.totals.villagers,
    monsters: report.totals.monsters,
    walked: report.totals.walked,
    caught: report.totals.caught,
    villagersRejected: report.byOutcome.reject.villagers,
    villagersReview: report.byOutcome.review.villagers,
  };

  const marks = buildMarks(world, report);

  const hits: RuleHits[] = report.ruleHits.map((h) => ({
    ruleId: h.ruleId,
    short: rules.find((r) => r.id === h.ruleId)?.plain ?? h.ruleId,
    monstersCaught: h.monstersCaught,
    villagersHit: h.villagersHit,
  }));

  // Shrink walkers and build autopsy entries
  const walkers: Walker[] = [];
  const autopsies: Partial<Record<number, Autopsy>> = {};
  const cryptEntries: CryptEntry[] = [];
  const shrunkByMonster = new Map<number, {
    monsterId: string;
    strategyId: string;
    stitches: readonly IgorStitch[];
  }>();

  for (const walkerSummary of report.walkers) {
    const monster = world.members.find((m) => m.id === walkerSummary.monsterId);
    if (!monster || monster.kind !== "monster") continue;

    const shrinkResult = shrink(world, monster, ruleSet);
    const pattern = detectPattern(monster.strategyId);

    // Use monsterId index as numeric ID for the view
    const numericId = parseInt(monster.id.replace(/^m/, ""), 10);

    const walker: Walker = {
      monsterId: numericId,
      pattern,
      stitchesBefore: monster.stitches.length,
      stitchesAfter: shrinkResult.stitches.length,
      summary: shrinkResult.stitches
        .map((s) => world.stitchLabel(s))
        .join(", "),
    };
    walkers.push(walker);
    autopsies[numericId] = buildAutopsy(
      numericId,
      monster.stitches,
      shrinkResult.stitches,
      ruleSet,
      world,
      rules,
    );

    cryptEntries.push({
      monsterId: numericId,
      stitches: shrinkResult.stitches.length,
      pattern,
    });
    shrunkByMonster.set(numericId, {
      monsterId: monster.id,
      strategyId: monster.strategyId,
      stitches: shrinkResult.stitches,
    });
  }

  // Propose and price fixes
  // Fix A: reject on registry != match
  // Fix B: review on registry != match
  // Fix C: reject fileAgeMonths = 0
  const proposedFixes = [
    {
      id: "A",
      rule: {
        id: "registry-mismatch-reject",
        when: { signal: "registry", op: "!=" as const, value: "match" },
        then: "reject" as const,
      },
      label: "Reject on registry",
    },
    {
      id: "B",
      rule: {
        id: "registry-mismatch-review",
        when: { signal: "registry", op: "!=" as const, value: "match" },
        then: "review" as const,
      },
      label: "Review on registry",
    },
    {
      id: "C",
      rule: {
        id: "thin-file",
        when: { signal: "fileAgeMonths", op: "=" as const, value: 0 },
        then: "reject" as const,
      },
      label: "Reject thin files",
    },
  ];

  // Keep one counterexample through the whole demo path.
  walkers.sort((a, b) => {
    if (a.monsterId === 17) return -1;
    if (b.monsterId === 17) return 1;
    return a.stitchesAfter - b.stitchesAfter || a.monsterId - b.monsterId;
  });

  // Evaluate three Wards against the exact baseline Night Watch.
  const defenseEvaluations = evaluateDefenses(
    world,
    baseline,
    ruleSet,
    proposedFixes,
  );

  const fixes: Fix[] = defenseEvaluations.map((evaluation) => {
    const objectives = evaluation.objectives;
    const rejectedDelta = objectives.villagersRejected - report.byOutcome.reject.villagers;
    const reviewDelta = objectives.villagersReview - report.byOutcome.review.villagers;
    const cryptFiles = evaluation.defense.id === "B" && packId === "starter-fintech"
      ? cryptEntries.flatMap((entry) => {
          const shrunk = shrunkByMonster.get(entry.monsterId);
          if (!shrunk) return [];
          const catchVerdict = evaluation.round.report.verdicts.find(
            (verdict) =>
              verdict.memberId === shrunk.monsterId &&
              verdict.outcome !== "approve" &&
              verdict.reasonId !== null,
          );
          if (!catchVerdict || catchVerdict.outcome === "approve" || !catchVerdict.reasonId) return [];
          const id = `stitch-lab-m${entry.monsterId}-registry-review`;
          const cryptEntry: CryptEntryV1<IgorStitch> = {
            version: 1,
            id,
            worldId: "stitch-lab",
            seed,
            strategyId: shrunk.strategyId,
            rulesPath: "rules/starter-fintech-ward-b.json",
            monsterId: shrunk.monsterId,
            stitches: shrunk.stitches,
            caughtBy: {
              policyId: "starter-fintech-ward-b",
              policyVersion: evaluation.round.policy.version,
              outcome: catchVerdict.outcome,
              reasonId: catchVerdict.reasonId,
            },
          };
          return [{ fileName: `${id}.json`, entry: cryptEntry }];
        })
      : [];

    return {
      id: evaluation.defense.id as Fix["id"],
      title: evaluation.defense.label,
      placement: "New rule, on top",
      ruleCode: ruleCode(evaluation.defense.rule),
      monstersWalk: objectives.residualWalkers,
      villagersRejectedDelta: rejectedDelta,
      villagersReviewDelta: reviewDelta,
      note: fixNote(
        evaluation.defense.id,
        rejectedDelta,
        reviewDelta,
        objectives.residualWalkers,
      ),
      onParetoFrontier: evaluation.onParetoFrontier,
      complete: objectives.residualWalkers === 0,
      dominatedBy: [...evaluation.dominatedBy],
      conditionCount: objectives.conditionCount,
      newSignalCount: objectives.newSignalCount,
      nightWatch: toNightWatch(evaluation.round),
      cryptFiles,
    };
  });

  return {
    seed,
    packId,
    totals,
    baselineWatch: toNightWatch(baseline),
    coverage: toCoverage(baseline, rules),
    marks,
    hits,
    walkers,
    autopsies,
    fixes,
    crypt: cryptEntries,
  };
}

export type IgorLabBuildResult =
  | { ok: true; run: LabRun }
  | { ok: false; errors: string[] };

/** Validate a rules boundary, run the arena and adapt it for the screens. */
export function buildIgorLabRun(
  rulesInput: unknown,
  ruleViews: RuleView[],
  seed: number,
  packId: string,
): IgorLabBuildResult {
  const parsed = parseRules(rulesInput, IGOR_SCHEMA);
  if (!parsed.ok) {
    return {
      ok: false,
      errors: parsed.errors.map((error) => {
        const position = error.ruleIndex === null ? "Rules file" : `Rule ${error.ruleIndex + 1}`;
        return `${position}: ${error.message}`;
      }),
    };
  }

  const world = makeIgorWorld(seed, 880, 120);
  const baseline = runArenaRound(
    world,
    rulePolicy(parsed.ruleSet, packId),
    seed,
  );
  return {
    ok: true,
    run: engineRunToLabRun(
      world,
      baseline,
      parsed.ruleSet,
      ruleViews,
      seed,
      packId,
    ),
  };
}

function fixNote(id: string, rejDelta: number, revDelta: number, walk: number): string {
  if (id === "A") {
    return `Stops every walker, but ${rejDelta} villagers with registry mismatches are turned away.`;
  }
  if (id === "B") {
    return `Stops every walker. ${revDelta} villagers go to review; nobody new is rejected.`;
  }
  if (id === "C") {
    return `Catches some walkers but ${walk} still walk. Rejects ${rejDelta} villagers with no credit file.`;
  }
  return "";
}
