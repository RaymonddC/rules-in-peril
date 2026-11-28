import type { DecisionPolicy } from "../policy/types";
import type { RunReport } from "../world/types";

export interface ReasonCoverage {
  readonly reasonId: string;
  readonly reachedRecords: number;
  readonly firedRecords: number;
}

export interface SignalCoverage {
  readonly signal: string;
  readonly read: boolean;
}

export interface StrategyCoverage {
  readonly strategyId: string;
  readonly generated: number;
  readonly caught: number;
  readonly walked: number;
}

export interface ArenaCoverage {
  readonly reasons: readonly ReasonCoverage[];
  readonly signals: readonly SignalCoverage[];
  readonly strategies: readonly StrategyCoverage[];
}

export interface ArenaDelta {
  readonly walkers: number;
  readonly villagersRejected: number;
  readonly villagersReview: number;
}

/** One reproducible attacker-versus-defender run: a Night Watch on screen. */
export interface ArenaRound<S> {
  readonly round: number;
  readonly seed: number;
  readonly policy: Pick<DecisionPolicy, "id" | "version">;
  readonly report: RunReport<S>;
  readonly coverage: ArenaCoverage;
  readonly deltaFromBaseline: ArenaDelta | null;
}

export interface ArenaTrace<S> {
  readonly seed: number;
  readonly rounds: readonly ArenaRound<S>[];
}
