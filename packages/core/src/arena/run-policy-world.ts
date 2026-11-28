import type { DecisionPolicy, PolicyVerdict } from "../policy/types";
import type { Outcome } from "../rules/types";
import type {
  Monster,
  RecordVerdict,
  RuleHitCount,
  RunReport,
  WalkerSummary,
  World,
} from "../world/types";
import type {
  ArenaCoverage,
  ArenaRound,
  ArenaTrace,
  ReasonCoverage,
  SignalCoverage,
  StrategyCoverage,
} from "./types";

/** Run every member through any deterministic DecisionPolicy. */
export function runPolicyWorld<S>(
  world: World<S>,
  policy: DecisionPolicy,
  seed: number,
): RunReport<S> {
  const verdicts: RecordVerdict[] = [];
  const walkers: WalkerSummary<S>[] = [];

  let villagers = 0;
  let monsters = 0;
  let walked = 0;
  let caught = 0;

  const rejectCounts = { villagers: 0, monsters: 0 };
  const reviewCounts = { villagers: 0, monsters: 0 };
  const approveCounts = { villagers: 0, monsters: 0 };

  // Compatibility field: generic policy reasons occupy the existing rule-hit
  // slots so current app adapters continue to work unchanged.
  const hitMap = new Map<string, { monstersCaught: number; villagersHit: number }>();
  for (const reasonId of policy.reasonIds) {
    if (hitMap.has(reasonId)) {
      throw new Error(`Decision policy reason id "${reasonId}" is duplicated.`);
    }
    hitMap.set(reasonId, { monstersCaught: 0, villagersHit: 0 });
  }

  for (const member of world.members) {
    const isVillager = member.kind === "villager";
    if (isVillager) villagers++;
    else monsters++;

    let firstCatchReasonId: string | null = null;
    let firstCatchOutcome: "reject" | "review" | null = null;
    let allApproved = true;
    const previousOutcomes: Outcome[] = [];

    for (let recordIndex = 0; recordIndex < member.records.length; recordIndex++) {
      const record = member.records[recordIndex]!;
      let verdict: PolicyVerdict;
      try {
        verdict = policy.evaluate(record, {
          recordIndex,
          previousOutcomes: previousOutcomes.slice(),
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        throw new Error(
          `Member "${member.id}" record ${recordIndex} could not be evaluated: ${message}`,
        );
      }

      if (verdict.reasonId !== null && !hitMap.has(verdict.reasonId)) {
        throw new Error(
          `Decision policy returned unknown reason id "${verdict.reasonId}".`,
        );
      }

      verdicts.push({
        memberId: member.id,
        recordIndex,
        outcome: verdict.outcome,
        ruleId: verdict.ruleId,
        reasonId: verdict.reasonId,
        trace: verdict.trace,
      });
      previousOutcomes.push(verdict.outcome);

      if (verdict.outcome !== "approve" && allApproved) {
        allApproved = false;
        firstCatchOutcome = verdict.outcome;
        firstCatchReasonId = verdict.reasonId;
      }
    }

    const memberOutcome = allApproved ? "approve" : firstCatchOutcome!;

    if (!allApproved && firstCatchReasonId !== null) {
      const entry = hitMap.get(firstCatchReasonId)!;
      if (isVillager) entry.villagersHit++;
      else entry.monstersCaught++;
    }

    if (!isVillager) {
      const monster = member as Monster<S>;
      if (allApproved && world.harmDone(monster.records)) {
        walked++;
        walkers.push({
          monsterId: monster.id,
          strategyId: monster.strategyId,
          stitches: monster.stitches,
        });
      } else {
        caught++;
      }
    }

    if (isVillager) {
      if (memberOutcome === "reject") rejectCounts.villagers++;
      else if (memberOutcome === "review") reviewCounts.villagers++;
      else approveCounts.villagers++;
    } else {
      const monster = member as Monster<S>;
      const walks = allApproved && world.harmDone(monster.records);
      if (walks) approveCounts.monsters++;
      else if (memberOutcome === "reject") rejectCounts.monsters++;
      else if (memberOutcome === "review") reviewCounts.monsters++;
      else approveCounts.monsters++;
    }
  }

  const ruleHits: RuleHitCount[] = policy.reasonIds.map((reasonId) => {
    const hits = hitMap.get(reasonId)!;
    return {
      ruleId: reasonId,
      monstersCaught: hits.monstersCaught,
      villagersHit: hits.villagersHit,
    };
  });

  return {
    seed,
    totals: {
      members: world.members.length,
      villagers,
      monsters,
      walked,
      caught,
    },
    byOutcome: {
      reject: rejectCounts,
      review: reviewCounts,
      approve: approveCounts,
    },
    ruleHits,
    walkers,
    verdicts,
  };
}

function coverageFor<S>(
  world: World<S>,
  policy: DecisionPolicy,
  report: RunReport<S>,
): ArenaCoverage {
  const reasonCounts = new Map<string, { reachedRecords: number; firedRecords: number }>();
  for (const reasonId of policy.reasonIds) {
    reasonCounts.set(reasonId, { reachedRecords: 0, firedRecords: 0 });
  }

  for (const verdict of report.verdicts) {
    for (const entry of verdict.trace) {
      const counts = reasonCounts.get(entry.reasonId);
      if (!counts) {
        throw new Error(`Policy trace contains unknown reason id "${entry.reasonId}".`);
      }
      if (entry.reached) counts.reachedRecords++;
      if (entry.fired) counts.firedRecords++;
    }
  }

  const reasons: ReasonCoverage[] = policy.reasonIds.map((reasonId) => {
    const counts = reasonCounts.get(reasonId)!;
    return { reasonId, ...counts };
  });

  const readSignals = new Set(policy.readSignals);
  const signals: SignalCoverage[] = Object.keys(world.schema)
    .sort()
    .map((signal) => ({ signal, read: readSignals.has(signal) }));

  const walkerIds = new Set(report.walkers.map((walker) => walker.monsterId));
  const strategyCounts = new Map<string, { generated: number; caught: number; walked: number }>();
  for (const member of world.members) {
    if (member.kind !== "monster") continue;
    let counts = strategyCounts.get(member.strategyId);
    if (!counts) {
      counts = { generated: 0, caught: 0, walked: 0 };
      strategyCounts.set(member.strategyId, counts);
    }
    counts.generated++;
    if (walkerIds.has(member.id)) counts.walked++;
    else counts.caught++;
  }

  const strategies: StrategyCoverage[] = [...strategyCounts].map(
    ([strategyId, counts]) => ({ strategyId, ...counts }),
  );

  return { reasons, signals, strategies };
}

/** Run one reproducible attacker-versus-defender round (a Night Watch). */
export function runArenaRound<S>(
  world: World<S>,
  policy: DecisionPolicy,
  seed: number,
  round = 0,
  baseline?: ArenaRound<S>,
): ArenaRound<S> {
  if (baseline && baseline.seed !== seed) {
    throw new Error("An arena round and its baseline must use the same seed.");
  }

  const report = runPolicyWorld(world, policy, seed);
  const deltaFromBaseline = baseline
    ? {
        walkers: report.totals.walked - baseline.report.totals.walked,
        villagersRejected:
          report.byOutcome.reject.villagers - baseline.report.byOutcome.reject.villagers,
        villagersReview:
          report.byOutcome.review.villagers - baseline.report.byOutcome.review.villagers,
      }
    : null;

  return {
    round,
    seed,
    policy: { id: policy.id, version: policy.version },
    report,
    coverage: coverageFor(world, policy, report),
    deltaFromBaseline,
  };
}

export function makeArenaTrace<S>(
  baseline: ArenaRound<S>,
  defended?: ArenaRound<S>,
): ArenaTrace<S> {
  if (defended && defended.seed !== baseline.seed) {
    throw new Error("Every Night Watch in an arena trace must use the same seed.");
  }
  return {
    seed: baseline.seed,
    rounds: defended ? [baseline, defended] : [baseline],
  };
}
