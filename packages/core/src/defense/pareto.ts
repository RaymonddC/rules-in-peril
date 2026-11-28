import type { DefenseObjectives } from "./types";

export interface ObjectiveCandidate {
  readonly id: string;
  readonly objectives: DefenseObjectives;
}

const OBJECTIVE_KEYS = [
  "residualWalkers",
  "villagersRejected",
  "villagersReview",
  "conditionCount",
  "newSignalCount",
] as const satisfies readonly (keyof DefenseObjectives)[];

/** True when a is no worse on every objective and strictly better on one. */
export function dominates(
  a: DefenseObjectives,
  b: DefenseObjectives,
): boolean {
  let strictlyBetter = false;
  for (const key of OBJECTIVE_KEYS) {
    if (a[key] > b[key]) return false;
    if (a[key] < b[key]) strictlyBetter = true;
  }
  return strictlyBetter;
}

/** Return every candidate id that dominates each candidate, preserving order. */
export function paretoDominators(
  candidates: readonly ObjectiveCandidate[],
): ReadonlyMap<string, readonly string[]> {
  const seen = new Set<string>();
  for (const candidate of candidates) {
    if (seen.has(candidate.id)) {
      throw new Error(`Defense id "${candidate.id}" is duplicated.`);
    }
    seen.add(candidate.id);
  }

  const result = new Map<string, readonly string[]>();
  for (const candidate of candidates) {
    const dominators = candidates
      .filter(
        (other) =>
          other !== candidate && dominates(other.objectives, candidate.objectives),
      )
      .map((other) => other.id);
    result.set(candidate.id, dominators);
  }
  return result;
}

/** Pareto-frontier candidates in stable input order. */
export function paretoFrontier<T extends ObjectiveCandidate>(
  candidates: readonly T[],
): readonly T[] {
  const dominators = paretoDominators(candidates);
  return candidates.filter((candidate) => dominators.get(candidate.id)?.length === 0);
}
