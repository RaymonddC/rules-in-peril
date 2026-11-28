// Compatibility fix-pricing API. The richer arena API lives in defense/.

import { runArenaRound } from "../arena/run-policy-world";
import { evaluateDefenses } from "../defense/evaluate-defenses";
import { rulePolicy } from "../policy/rule-policy";
import type { RunReport, World } from "../world/types";
import type { Rule, RuleSet } from "../rules/types";

export interface ProposedFix {
  id: string;
  rule: Rule;
  label: string;
}

export interface PricedFix {
  id: string;
  label: string;
  /** Human-readable "signal op value" or compound condition. */
  ruleCode: string;
  /** Walkers remaining after this fix. */
  monstersWalk: number;
  /** Change in villagers rejected vs the supplied baseline report. */
  villagersRejectedDelta: number;
  /** Change in villagers in review vs the supplied baseline report. */
  villagersReviewDelta: number;
}

function ruleToCode(rule: Rule): string {
  const when = rule.when;
  if ("all" in when) {
    return when.all.map((condition) =>
      `${condition.signal} ${condition.op} ${condition.value}`,
    ).join(" and ");
  }
  return `${when.signal} ${when.op} ${when.value}`;
}

/**
 * Preserve the original compact pricing result for current app adapters.
 * New code should use evaluateDefenses for totals, rounds and Pareto evidence.
 */
export function priceFixes<S>(
  world: World<S>,
  baseReport: RunReport<S>,
  baseRuleSet: RuleSet,
  fixes: readonly ProposedFix[],
  seed: number,
): readonly PricedFix[] {
  const baseline = runArenaRound(
    world,
    rulePolicy(baseRuleSet, "baseline"),
    seed,
  );
  const evaluations = evaluateDefenses(world, baseline, baseRuleSet, fixes);

  return evaluations.map(({ defense, objectives }) => ({
    id: defense.id,
    label: defense.label,
    ruleCode: ruleToCode(defense.rule),
    monstersWalk: objectives.residualWalkers,
    villagersRejectedDelta:
      objectives.villagersRejected - baseReport.byOutcome.reject.villagers,
    villagersReviewDelta:
      objectives.villagersReview - baseReport.byOutcome.review.villagers,
  }));
}
