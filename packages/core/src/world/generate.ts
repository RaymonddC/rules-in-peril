// Seeded world generation helpers and the RuleSet compatibility runner.
// No DOM, no Node built-ins, no Math.random(), no Date.now().

import { runPolicyWorld } from "../arena/run-policy-world";
import { rulePolicy } from "../policy/rule-policy";
import type { RuleSet } from "../rules/types";
import type { RunReport, World } from "./types";

// ---------------------------------------------------------------------------
// Seeded PRNG (mulberry32 — deterministic, no global state)
// ---------------------------------------------------------------------------

export function makePrng(seed: number): () => number {
  let s = seed >>> 0;
  return function next(): number {
    s += 0x6d2b79f5;
    let z = s;
    z = Math.imul(z ^ (z >>> 15), z | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    return ((z ^ (z >>> 14)) >>> 0) / 0x100000000;
  };
}

/** Pick a random integer in [0, n). */
export function randInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

/** Pick a random element from an array. */
export function pick<T>(rng: () => number, arr: readonly T[]): T {
  if (arr.length === 0) throw new Error("pick: empty array");
  return arr[randInt(rng, arr.length)]!;
}

/** Shuffle a copy of an array in-place using Fisher-Yates. */
export function shuffle<T>(rng: () => number, arr: readonly T[]): T[] {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = randInt(rng, i + 1);
    const tmp = out[i]!;
    out[i] = out[j]!;
    out[j] = tmp;
  }
  return out;
}

/**
 * Compatibility API for current callers. The ordered RuleSet is adapted to a
 * DecisionPolicy, then evaluated by the generic arena runner.
 */
export function runWorld<S>(
  world: World<S>,
  ruleSet: RuleSet,
  seed: number,
): RunReport<S> {
  return runPolicyWorld(world, rulePolicy(ruleSet), seed);
}
