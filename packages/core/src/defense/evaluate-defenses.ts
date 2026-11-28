import { runArenaRound } from "../arena/run-policy-world";
import type { ArenaRound } from "../arena/types";
import { rulePolicy } from "../policy/rule-policy";
import { signalsRead } from "../rules/evaluate";
import type { Rule, RuleSet } from "../rules/types";
import type { World } from "../world/types";
import { paretoDominators } from "./pareto";
import type {
  DefenseEvaluation,
  DefenseObjectives,
  ProposedDefense,
} from "./types";

function conditionCount(rule: Rule): number {
  return "all" in rule.when ? rule.when.all.length : 1;
}

function newSignalCount(rule: Rule, baseRuleSet: RuleSet): number {
  const base = new Set(signalsRead(baseRuleSet));
  const defenseSignals = signalsRead({ rules: [rule] });
  return defenseSignals.filter((signal) => !base.has(signal)).length;
}

function assertUniqueDefenseIds(defenses: readonly ProposedDefense[]): void {
  const seen = new Set<string>();
  for (const defense of defenses) {
    if (seen.has(defense.id)) {
      throw new Error(`Defense id "${defense.id}" is duplicated.`);
    }
    seen.add(defense.id);
  }
}

/** Evaluate candidate Wards against the exact same world and baseline seed. */
export function evaluateDefenses<S>(
  world: World<S>,
  baseline: ArenaRound<S>,
  baseRuleSet: RuleSet,
  defenses: readonly ProposedDefense[],
): readonly DefenseEvaluation<S>[] {
  assertUniqueDefenseIds(defenses);

  const pending = defenses.map((defense) => {
    const defendedRules: RuleSet = {
      rules: [defense.rule, ...baseRuleSet.rules],
    };
    const policy = rulePolicy(defendedRules, `ward:${defense.id}`);
    const round = runArenaRound(
      world,
      policy,
      baseline.seed,
      baseline.round + 1,
      baseline,
    );
    const objectives: DefenseObjectives = {
      residualWalkers: round.report.totals.walked,
      villagersRejected: round.report.byOutcome.reject.villagers,
      villagersReview: round.report.byOutcome.review.villagers,
      conditionCount: conditionCount(defense.rule),
      newSignalCount: newSignalCount(defense.rule, baseRuleSet),
    };
    return { defense, policy, round, objectives };
  });

  const dominators = paretoDominators(
    pending.map(({ defense, objectives }) => ({ id: defense.id, objectives })),
  );

  return pending.map(({ defense, policy, round, objectives }) => {
    const dominatedBy = dominators.get(defense.id) ?? [];
    return {
      defense,
      policy,
      round,
      objectives,
      onParetoFrontier: dominatedBy.length === 0,
      dominatedBy,
    };
  });
}
