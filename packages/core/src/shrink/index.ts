// Shrink + autopsy. Pure TypeScript, no DOM, no Node built-ins.
// Greedy left-to-right scan: for each stitch, try removing it.
// If the monster still walks (all records approved AND harmDone), drop it.
// Repeat until one full pass finds nothing to remove.

import { rulePolicy } from "../policy/rule-policy";
import type { DecisionPolicy } from "../policy/types";
import type { Outcome, RuleSet, Signals } from "../rules/types";
import type { World, Monster } from "../world/types";

export interface ShrinkResult<S> {
  /** The remaining stitches after shrinking. */
  readonly stitches: readonly S[];
  /** How many stitches were removed. */
  readonly removedCount: number;
  /**
   * Signals changed by remaining stitches that no policy reason reads.
   * Sorted, no duplicates.
   */
  readonly blindSpot: readonly string[];
}

function policyApprovesAll(
  policy: DecisionPolicy,
  records: readonly Signals[],
): boolean {
  const previousOutcomes: Outcome[] = [];
  for (let recordIndex = 0; recordIndex < records.length; recordIndex++) {
    const verdict = policy.evaluate(records[recordIndex]!, {
      recordIndex,
      previousOutcomes: previousOutcomes.slice(),
    });
    previousOutcomes.push(verdict.outcome);
    if (verdict.outcome !== "approve") return false;
  }
  return true;
}

function monsterWalks<S>(
  world: World<S>,
  policy: DecisionPolicy,
  stitches: readonly S[],
): boolean {
  const records = world.records(stitches);
  return world.harmDone(records) && policyApprovesAll(policy, records);
}

/**
 * Shrink a walking monster against any deterministic policy. The result is
 * locally smallest: removing any one remaining stitch stops the walk.
 */
export function shrinkPolicy<S>(
  world: World<S>,
  monster: Monster<S>,
  policy: DecisionPolicy,
): ShrinkResult<S> {
  let current: readonly S[] = monster.stitches.slice();
  const originalCount = current.length;

  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < current.length; i++) {
      const candidate = [...current.slice(0, i), ...current.slice(i + 1)];
      if (monsterWalks(world, policy, candidate)) {
        current = candidate;
        changed = true;
        break;
      }
    }
  }

  const read = new Set(policy.readSignals);
  const blindSet = new Set<string>();
  for (const stitch of current) {
    for (const signal of world.signalsChanged(stitch)) {
      if (!read.has(signal)) blindSet.add(signal);
    }
  }

  return {
    stitches: current,
    removedCount: originalCount - current.length,
    blindSpot: [...blindSet].sort(),
  };
}

/** Compatibility wrapper for the current user-facing ordered RuleSet. */
export function shrink<S>(
  world: World<S>,
  monster: Monster<S>,
  ruleSet: RuleSet,
): ShrinkResult<S> {
  return shrinkPolicy(world, monster, rulePolicy(ruleSet));
}
