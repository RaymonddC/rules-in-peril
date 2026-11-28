import type { Outcome, Signals, Verdict } from "../rules/types";

/**
 * Deterministic context for one policy decision inside a member's record
 * sequence. It deliberately carries no member id, truth label, strategy id or
 * World reference.
 */
export interface PolicyContext {
  /** Zero-based position inside the member's record sequence. */
  readonly recordIndex: number;
  /** Outcomes returned for earlier records in the same sequence. */
  readonly previousOutcomes: readonly Outcome[];
}

/** Evidence about one stable policy reason during an evaluation. */
export interface PolicyTraceEntry {
  readonly reasonId: string;
  /** True when the policy evaluated this reason. */
  readonly reached: boolean;
  /** True when this reason produced the verdict. */
  readonly fired: boolean;
}

/** A normal RIP verdict plus policy-agnostic reason and trace evidence. */
export interface PolicyVerdict extends Verdict {
  /** Stable reason id, or null when the policy used its default. */
  readonly reasonId: string | null;
  readonly trace: readonly PolicyTraceEntry[];
}

/**
 * A pure deterministic defender. Implementations see signals and deterministic
 * sequence context only. They cannot see whether the member is a villager or
 * monster.
 */
export interface DecisionPolicy {
  readonly id: string;
  /** Stable content identifier. It is not a security hash. */
  readonly version: string;
  /** Every reason the policy can report, in evaluation order. */
  readonly reasonIds: readonly string[];
  /** Signals this policy reads, sorted and without duplicates. */
  readonly readSignals: readonly string[];
  evaluate(signals: Signals, context: PolicyContext): PolicyVerdict;
}
