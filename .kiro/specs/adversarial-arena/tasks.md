# Implementation Plan: Adversarial Policy Arena

Each task leaves the repository runnable. Run tasks in order. A task is complete only when its listed tests pass. The existing `PostTaskExec` property-test hook should run after every completed task; never weaken a property or pin a seed to avoid a failure.

- [x] 1. Add the decision-policy foundation
  - Create `packages/core/src/policy/types.ts` with `PolicyContext`, `PolicyTraceEntry`, `PolicyVerdict` and `DecisionPolicy`.
  - Create `packages/core/src/policy/rule-policy.ts` with `rulePolicy(ruleSet, id?)` and deterministic policy versioning.
  - Trace reached, fired and unreached rule reasons in policy order.
  - Export policy types and functions from `@rip/core` without removing any current export.
  - Add example tests for early match, default approve, trace order and stable versions.
  - Add `rule-policy.prop.test.ts` for RulePolicy equivalence and equal-signals label blindness.
  - _Requirements: 1.1–1.6; Properties 1–2_

- [x] 2. Give every monster a stable attack-strategy identity
  - Add required `strategyId` to core's `Monster<S>` type. Keep it outside Signals.
  - Update the neutral core test world with `single-record` and `multi-record` strategies.
  - Update Igor to emit all six strategy ids from `product.md`.
  - Update Salt Circle to emit `split-refund`.
  - Update fixtures and tests; prove policies cannot receive strategy ids.
  - _Requirements: 4.3–4.6, 6.1–6.6_

- [x] 3. Add policy-aware runs, coverage and Night Watch rounds
  - Create `packages/core/src/arena/types.ts` and `run-policy-world.ts`.
  - Evaluate multi-record members in order with deterministic PolicyContext.
  - Aggregate reason reach/fire counts, schema signal read/unread status and generated/caught/walked counts by strategy.
  - Create `runArenaRound` and `makeArenaTrace` with baseline deltas and no clock, path or generated id.
  - Keep `runWorld(world, ruleSet, seed)` as a compatibility wrapper over RulePolicy.
  - Add example tests with exact hand-calculated coverage.
  - Add arena property tests for round replay and coverage conservation.
  - _Requirements: 2.1–2.6, 4.1–4.7, 6.1–6.5; Properties 3–4_

- [x] 4. Generalize shrinking to decision policies
  - Add `shrinkPolicy(world, monster, policy)`.
  - Keep `shrink(world, monster, ruleSet)` as a compatibility wrapper.
  - Use `policy.readSignals` for blind spots.
  - Re-run all current shrink example and property tests through RulePolicy.
  - Verify seed 1818 monster #17 still shrinks to a child's ID number and a made-up name, with `registry` as the blind spot.
  - _Requirements: 3.1–3.5; carried shrink properties_

- [x] 5. Evaluate Wards and calculate the Pareto frontier
  - Create `packages/core/src/defense/types.ts`, `evaluate-defenses.ts` and `pareto.ts`.
  - Measure residual walkers, total villagers rejected, total villagers reviewed, defense condition count and newly read signal count.
  - Mark each defense as frontier or dominated and name every dominator in stable input order.
  - Keep `priceFixes` as a compatibility wrapper.
  - Add example tests for dominance and a real security/friction trade-off.
  - Add property tests for sound dominance and baseline immutability.
  - Verify seed 1818 registry review leaves zero walkers and at most 1% of villagers rejected.
  - _Requirements: 5.1–5.7; Properties 5–6_

- [x] 6. Add deterministic arena reporting and CLI evidence
  - Add `formatArenaTrace` with baseline round, coverage, Wards, Pareto status and defended-round delta.
  - Update the project CLI report to use the arena while retaining the current plain report API.
  - Ensure the Markdown contains the coverage disclaimer and no timestamps or machine paths.
  - Add deterministic report tests.
  - Run `npm run report` and review `reports/latest.md` for exact measured claims.
  - _Requirements: 2.4–2.6, 4.7, 8.2, 8.5_

- [x] 7. Turn Igor into the complete Halloween arena demo
  - Update the Igor adapter with Night Watch, coverage and Pareto view models.
  - Put demo monster #17 first so the Lab CTA, Autopsy and Close the gap follow one counterexample.
  - Change the visible path to `Raise the monsters → Night Watch → Autopsy → Cast a ward → Crypt`.
  - Pair every themed term with its plain meaning on first use.
  - Show rule/signal/strategy coverage with the non-proof disclaimer.
  - Show `Frontier` or `Dominated` on each Ward using text as well as color.
  - On Ward selection, show the deterministic post-defense Night Watch and delta.
  - Remove the invalid-custom-rule fallback to `sampleRun`; return validation errors instead.
  - Preserve keyboard behavior, semantic headings and reduced motion.
  - Add adapter tests for baseline, selected Ward and validation failure.
  - _Requirements: 2.1–2.3, 4.1–4.7, 5.5–5.7, 7.1–7.6_

- [x] 8. Turn Salt Circle into the stateful second arena
  - Add Night Watch, coverage, Wards, Pareto status and post-defense rerun to the Salt Circle adapter and screens.
  - Keep the four-$499 split-refund counterexample and `runningTotal` blind spot computed from the engine.
  - Remove scaffold guardrails from technical counts, or visibly label them as illustrative and exclude them from coverage.
  - Demonstrate that one skeleton supports several records per member and prior outcomes in policy context.
  - Preserve the existing visual language, keyboard behavior and reduced motion.
  - Add adapter tests for the split-refund baseline and selected Ward.
  - _Requirements: 4.4–4.7, 5.5, 6.2–6.6, 7.1–7.6_

- [x] 9. Use Kiro custom agents for an independent attacker/defender review
  - Create narrowly scoped workspace agents under `.kiro/agents/`: `monster-doctor`, `grave-warden` and `crypt-auditor`.
  - Restrict Monster Doctor to synthetic strategy review; it must not describe real-system evasion.
  - Restrict Grave Warden to candidate policy defenses and villager-price trade-offs.
  - Restrict Crypt Auditor to read-only review plus test commands; it cannot edit production code.
  - Run the agents on the implemented arena and retain their actual findings in the Kiro session export.
  - Apply only findings that are supported by the spec and tests; record one accepted or rejected finding in the README.
  - Do not claim these agents were used until the invocation has actually occurred.
  - _Requirements: 8.6; Technological Implementation evidence_

- [ ] 10. Validate the complete product and update submission evidence
  - Run `npx vitest run`; every example and property test must pass once, not in watch mode.
  - Run `npm run build:site`; both apps must build.
  - Run `npm run report`; review deterministic output.
  - Manually test the primary Igor path and Salt Circle path in the built site, including keyboard and reduced-motion behavior.
  - Update `README.md` and `docs/technical-depth.md` with only results that actually occurred.
  - Record how the arena spec differed from the earlier chat-first build and what the PostTaskExec hook did.
  - Export the Kiro IDE session; inspect it for personal data and machine paths before sharing excerpts.
  - Commit the spec, implementation and evidence together with no generated logs or `dist/` output.
  - _Requirements: 8.1–8.6 and all hackathon alignment rows_
