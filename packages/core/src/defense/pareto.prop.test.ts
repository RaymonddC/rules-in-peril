// Feature: adversarial-arena
// Property 5: Pareto dominance is sound
// Property 6: Defense evaluation does not mutate the baseline

import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { runArenaRound } from "../arena/run-policy-world";
import { rulePolicy } from "../policy/rule-policy";
import { arbRuleSet } from "../rules/arbitraries";
import { makeTestWorld, TEST_SCHEMA } from "../world/test-world";
import { evaluateDefenses } from "./evaluate-defenses";
import { dominates, paretoDominators, paretoFrontier } from "./pareto";
import type { DefenseObjectives } from "./types";

const arbObjectives: fc.Arbitrary<DefenseObjectives> = fc.record({
  residualWalkers: fc.integer({ min: 0, max: 20 }),
  villagersRejected: fc.integer({ min: 0, max: 30 }),
  villagersReview: fc.integer({ min: 0, max: 30 }),
  conditionCount: fc.integer({ min: 1, max: 5 }),
  newSignalCount: fc.integer({ min: 0, max: 5 }),
});

describe("Property 5: Pareto dominance is sound", () => {
  it("every dominated defense has a valid dominator and no frontier defense does", () => {
    fc.assert(
      fc.property(
        fc.array(arbObjectives, { minLength: 0, maxLength: 15 }),
        (vectors) => {
          const candidates = vectors.map((objectives, index) => ({
            id: `d${index}`,
            objectives,
          }));
          const byId = new Map(candidates.map((candidate) => [candidate.id, candidate]));
          const dominators = paretoDominators(candidates);
          const frontier = new Set(paretoFrontier(candidates).map((candidate) => candidate.id));

          for (const candidate of candidates) {
            const ids = dominators.get(candidate.id) ?? [];
            expect(frontier.has(candidate.id)).toBe(ids.length === 0);
            for (const id of ids) {
              expect(dominates(byId.get(id)!.objectives, candidate.objectives)).toBe(true);
            }
            if (frontier.has(candidate.id)) {
              for (const other of candidates) {
                if (other.id !== candidate.id) {
                  expect(dominates(other.objectives, candidate.objectives)).toBe(false);
                }
              }
            }
          }
        },
      ),
      { numRuns: 200 },
    );
  });
});

describe("Property 6: Defense evaluation does not mutate the baseline", () => {
  it("leaves the world, RuleSet and baseline round deeply unchanged", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 1_000_000 }),
        arbRuleSet(TEST_SCHEMA),
        (seed, ruleSet) => {
          const world = makeTestWorld(seed, 10, 8);
          const baseline = runArenaRound(world, rulePolicy(ruleSet), seed);
          const defenses = [
            {
              id: "ward",
              label: "Review high score",
              rule: {
                id: "ward-high-score",
                when: { signal: "score", op: ">" as const, value: 70 },
                then: "review" as const,
              },
            },
          ];
          const beforeMembers = JSON.stringify(world.members);
          const beforeSchema = JSON.stringify(world.schema);
          const beforeRules = JSON.stringify(ruleSet);
          const beforeBaseline = JSON.stringify(baseline);
          const beforeDefenses = JSON.stringify(defenses);

          const evaluations = evaluateDefenses(world, baseline, ruleSet, defenses);
          const replay = evaluateDefenses(world, baseline, ruleSet, defenses);

          expect(evaluations).toHaveLength(1);
          expect(JSON.stringify(replay)).toBe(JSON.stringify(evaluations));
          expect(JSON.stringify(world.members)).toBe(beforeMembers);
          expect(JSON.stringify(world.schema)).toBe(beforeSchema);
          expect(JSON.stringify(ruleSet)).toBe(beforeRules);
          expect(JSON.stringify(baseline)).toBe(beforeBaseline);
          expect(JSON.stringify(defenses)).toBe(beforeDefenses);
        },
      ),
      { numRuns: 100 },
    );
  });
});
