// Feature: adversarial-arena
// Property 3: Round replay
// Property 4: Coverage conservation

import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { rulePolicy } from "../policy/rule-policy";
import { arbRuleSet } from "../rules/arbitraries";
import { makeTestWorld, TEST_SCHEMA } from "../world/test-world";
import { runArenaRound } from "./run-policy-world";
import { formatArenaTrace } from "./report";

const arbInput = fc
  .tuple(
    fc.integer({ min: 1, max: 1_000_000 }),
    fc.integer({ min: 0, max: 30 }),
    fc.integer({ min: 0, max: 20 }),
    arbRuleSet(TEST_SCHEMA),
  )
  .map(([seed, villagers, monsters, ruleSet]) => ({
    seed,
    villagers,
    monsters,
    ruleSet,
  }));

describe("Property 3: Round replay", () => {
  it("same world, policy and seed give deeply equal Night Watch data", () => {
    fc.assert(
      fc.property(arbInput, ({ seed, villagers, monsters, ruleSet }) => {
        const world = makeTestWorld(seed, villagers, monsters);
        const policy = rulePolicy(ruleSet, "property-policy");
        const first = runArenaRound(world, policy, seed);
        const second = runArenaRound(world, policy, seed);
        expect(second).toEqual(first);
        expect(
          formatArenaTrace({ seed, rounds: [second] }),
        ).toBe(formatArenaTrace({ seed, rounds: [first] }));
      }),
      { numRuns: 150 },
    );
  });
});

describe("Property 4: Coverage conservation", () => {
  it("coverage accounts for every strategy, reason and schema signal exactly once", () => {
    fc.assert(
      fc.property(arbInput, ({ seed, villagers, monsters, ruleSet }) => {
        const world = makeTestWorld(seed, villagers, monsters);
        const policy = rulePolicy(ruleSet);
        const round = runArenaRound(world, policy, seed);

        const generated = round.coverage.strategies.reduce(
          (sum, strategy) => sum + strategy.generated,
          0,
        );
        expect(generated).toBe(round.report.totals.monsters);

        for (const strategy of round.coverage.strategies) {
          expect(strategy.caught + strategy.walked).toBe(strategy.generated);
        }

        expect(round.coverage.reasons.map((reason) => reason.reasonId)).toEqual(
          policy.reasonIds,
        );
        expect(new Set(round.coverage.reasons.map((reason) => reason.reasonId)).size).toBe(
          round.coverage.reasons.length,
        );

        expect(round.coverage.signals.map((signal) => signal.signal)).toEqual(
          Object.keys(world.schema).sort(),
        );
        expect(new Set(round.coverage.signals.map((signal) => signal.signal)).size).toBe(
          round.coverage.signals.length,
        );
      }),
      { numRuns: 150 },
    );
  });
});
