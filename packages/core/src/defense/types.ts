import type { ArenaRound } from "../arena/types";
import type { DecisionPolicy } from "../policy/types";
import type { Rule } from "../rules/types";

/** A candidate rule repair: a Ward in the Halloween interface. */
export interface ProposedDefense {
  readonly id: string;
  readonly label: string;
  /** The new rule is placed above the existing ordered policy. */
  readonly rule: Rule;
}

/** Every objective is minimized. Review and rejection remain separate costs. */
export interface DefenseObjectives {
  readonly residualWalkers: number;
  readonly villagersRejected: number;
  readonly villagersReview: number;
  readonly conditionCount: number;
  readonly newSignalCount: number;
}

export interface DefenseEvaluation<S> {
  readonly defense: ProposedDefense;
  readonly policy: DecisionPolicy;
  readonly round: ArenaRound<S>;
  readonly objectives: DefenseObjectives;
  readonly onParetoFrontier: boolean;
  /** Stable ids of all defenses that dominate this one, in input order. */
  readonly dominatedBy: readonly string[];
}
