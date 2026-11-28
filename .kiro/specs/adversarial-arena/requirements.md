# Requirements Document: Adversarial Policy Arena

## Introduction

RIP is a deterministic attacker-versus-defender simulator for decision policies. A policy is the defender. Synthetic worlds generate monsters that try to cause harm while being approved. RIP finds a harmful counterexample, shrinks it to the smallest found by the search, proposes defenses, measures their cost to villagers, re-runs the attacker, and keeps caught counterexamples in the crypt.

This spec deepens the existing Skeleton Crew without replacing its two apps:

- **Igor** tests one-record identity decisions.
- **Salt Circle** tests multi-record agent-action sequences.

The Halloween presentation explains the mechanics instead of hiding them:

- **Raise the monsters** — generate attacks.
- **Night watch** — run an attack/defense round.
- **Autopsy** — shrink a harmful allowed scenario.
- **Ward** — a candidate policy repair.
- **Crypt** — retained regression counterexamples.

The plain technical term SHALL appear with each themed term on first use.

This spec serves R2, R4, R5 and R7 in `product.md`.

## Scope

### In scope

- An internal `DecisionPolicy` abstraction with the current ordered rule set as its first adapter.
- Deterministic attack/defense rounds.
- Rule, signal and attack-strategy coverage.
- Pareto-frontier ranking of proposed defenses.
- A reproducible round trace before and after a selected defense.
- Halloween-themed copy that remains understandable and accessible.
- Igor as the single-record proof and Salt Circle as the stateful, multi-record proof.

### Out of scope

- Uploading or executing user-written JavaScript.
- Runtime LLM or ML calls.
- Network requests, accounts, a backend or a database.
- Testing arbitrary software outside the `DecisionPolicy` contract.
- Autonomous exploitation, scanning or interaction with real systems.
- Claiming formal safety, compliance, a global minimum or exhaustive attack coverage.
- Replacing the existing `rules.json` format in this submission.

## Glossary

- **Decision_Policy**: A deterministic defender that returns `approve`, `review` or `reject`, plus the reason for one signal record.
- **Rule_Policy**: A Decision_Policy backed by RIP's ordered `Rule_Set`. First match wins; default is approve.
- **Attack_Strategy**: A named, synthetic way a world constructs monsters, such as `borrowed-number` or `split-refund`.
- **Arena_Round**: One run of a policy against the same seeded world, with the policy version, report, coverage and selected defense recorded.
- **Counterexample**: A monster for which every required policy decision is approve and the world's `harmDone` predicate is true.
- **Ward**: The Halloween screen word for a Proposed_Defense.
- **Proposed_Defense**: A candidate policy change evaluated on the same world as the baseline.
- **Pareto_Frontier**: Proposed defenses for which no other defense is at least as good on every measured objective and better on at least one.
- **Coverage**: Evidence about which policy rules, signals and attack strategies the run exercised. Coverage is not proof of safety.
- **Night_Watch**: The Halloween screen word for an Arena_Round trace.

## Requirements

### Requirement 1: Evaluate through a decision-policy contract

**User Story:** As a skeleton-template author, I want the arena to depend on a policy contract instead of one rule implementation, so that another deterministic decision system can reuse the skeleton later.

**Serves:** R2, R3, Skeleton Crew flexibility

#### Acceptance Criteria

1. THE Arena SHALL define a pure `DecisionPolicy` interface that evaluates one signal record and returns an Outcome and a stable reason id.
2. THE Arena SHALL provide a `RulePolicy` adapter whose verdicts equal the existing rule engine's verdicts for every valid Rule_Set and Signals input.
3. THE RulePolicy SHALL preserve first-match-wins behavior and default approve.
4. THE DecisionPolicy SHALL receive signals and deterministic policy context only; it SHALL NOT receive a Member, Truth_Label, Monster, Villager or World.
5. THE existing `runWorld(world, ruleSet, seed)` API SHALL continue to work so existing callers are not broken.
6. THE user-facing input for this submission SHALL remain validated `rules.json`; THE application SHALL NOT execute uploaded code.

### Requirement 2: Record deterministic attacker-versus-defender rounds

**User Story:** As a risk engineer, I want to see what the attacker found before and after a defense, so that I can tell whether the defense closed the demonstrated gap.

**Serves:** R2, R5, R7

#### Acceptance Criteria

1. WHEN the Arena runs a Decision_Policy against a World, THE Arena SHALL return an Arena_Round containing seed, policy id, policy version, report, coverage and walkers.
2. WHEN a Proposed_Defense is selected, THE Arena SHALL create a new policy version, run the same seeded World again and append a second Arena_Round.
3. THE second Arena_Round SHALL report residual walkers and the changes in villager reject and review counts from the first round.
4. GIVEN the same World seed, policy versions and Proposed_Defenses, THE Arena SHALL return byte-equivalent round data every time.
5. THE Arena_Round SHALL contain no timestamp, machine path, hostname or random id.
6. THE application SHALL call an Arena_Round a **Night watch** on screen and SHALL explain that it is one reproducible attacker-versus-defender round.

### Requirement 3: Identify counterexamples and shrink them

**User Story:** As a defender, I want a harmful allowed scenario reduced to its essential parts, so that I can understand the gap instead of reading a large generated case.

**Serves:** R4

#### Acceptance Criteria

1. A Monster SHALL be a Counterexample only when every required policy verdict is `approve` and `world.harmDone(records)` is true.
2. THE existing shrink properties SHALL remain true under RulePolicy: shrink keeps walking, never adds stitches, is locally smallest and is deterministic.
3. THE screen SHALL call the result **the smallest found by the search** and SHALL NOT claim a proven or global minimum.
4. THE Autopsy SHALL name the remaining stitches, the policy reasons tested and signals changed by the stitches that the policy does not read.
5. WHEN a remaining stitch is removed from a locally smallest Counterexample, THEN the rebuilt scenario SHALL be caught or SHALL no longer do harm.

### Requirement 4: Measure policy and attacker coverage

**User Story:** As an auditor, I want evidence about what the simulation exercised, so that I can distinguish a broad run from an untested claim of safety.

**Serves:** R2, R7

#### Acceptance Criteria

1. THE Arena_Round SHALL list every rule id in the RulePolicy and whether the run reached or fired that rule.
2. THE Arena_Round SHALL list every signal in the World schema and classify it as read or unread by the RulePolicy.
3. EACH Monster SHALL carry a stable Attack_Strategy id supplied by its World.
4. THE Arena_Round SHALL count generated, caught and walked monsters by Attack_Strategy.
5. Igor SHALL report all six strategy ids from `product.md`: `borrowed-number`, `manipulated-twin`, `fully-fabricated`, `ring`, `piggyback` and `aged-then-bust-out`.
6. Salt Circle SHALL report at least the `split-refund` strategy.
7. THE UI and report SHALL state that coverage describes what ran and does not prove safety or completeness.

### Requirement 5: Rank defenses on a Pareto frontier

**User Story:** As a product owner, I want to compare security gain with honest-user friction, so that the tool does not call a defense good merely because it blocks more people.

**Serves:** R5

#### Acceptance Criteria

1. FOR EACH Proposed_Defense, THE Arena SHALL measure residual walkers, villagers rejected, villagers sent to review, condition count and newly read signals.
2. THE Arena SHALL mark a Proposed_Defense as Pareto-dominated only when another defense is no worse on all measured objectives and better on at least one.
3. THE Arena SHALL return the Pareto_Frontier in stable input order.
4. THE Arena SHALL NOT select a single universally best defense without an explicit user preference or constraint.
5. THE UI SHALL call a Proposed_Defense a **Ward** and SHALL show its plain policy change, residual walkers and villager price next to the themed label.
6. FOR seed 1818 and the starter fintech pack, THE registry-review defense SHALL leave zero walkers and keep villager rejection at or below 1%.
7. A Proposed_Defense that leaves walkers SHALL be visibly marked as incomplete even if it reduces the attack-success rate.

### Requirement 6: Demonstrate one skeleton with two distinct arenas

**User Story:** As a Skeleton Crew judge, I want two structurally different applications on the same foundation, so that reuse is demonstrated rather than asserted.

**Serves:** R2, R7, Skeleton Crew category

#### Acceptance Criteria

1. Igor SHALL implement a single-record member: one applicant produces one signal record.
2. Salt Circle SHALL implement a multi-record member: one agent task produces one signal record per action.
3. BOTH apps SHALL use the same DecisionPolicy, Arena_Round, coverage, shrink and defense-pricing contracts from `packages/core`.
4. THE two apps SHALL remain in `apps/igor/` and `apps/salt-circle/` and SHALL NOT import each other.
5. `packages/core` SHALL contain no Igor, identity, Salt Circle, refund or agent terminology.
6. A new world SHALL be implementable without changing core by supplying schema, members, records, harmDone, stitch labels, changed signals and strategy ids.

### Requirement 7: Preserve the Kiroween presentation without hiding meaning

**User Story:** As a judge, I want a memorable Halloween interface whose metaphors help me follow the technical flow, so that the theme improves the product rather than obscuring it.

**Serves:** Design and Presentation judging criteria

#### Acceptance Criteria

1. THE primary demo path SHALL read: **Raise the monsters → Night watch → Autopsy → Cast a ward → Crypt**.
2. ON first use of a themed term, THE UI SHALL show its plain meaning in the same screen or accessible help text.
3. THE interface SHALL preserve keyboard operation, reduced-motion behavior, readable contrast and existing semantic headings.
4. THE themed copy SHALL NOT describe real personal data, real identity formats, real companies or instructions for defeating a real system.
5. THE demo SHALL follow one Counterexample through generation, shrinking, defense evaluation, attacker re-run and regression storage in under three minutes.
6. Igor and Salt Circle SHALL share the same visual language while retaining distinct monsters and screen structures.

### Requirement 8: Produce reproducible evidence

**User Story:** As a compliance reviewer, I want the simulation's claims backed by tests and a replayable report, so that the presentation can be independently checked.

**Serves:** R2, R4, R5, R7 and Technological Implementation judging criterion

#### Acceptance Criteria

1. EACH correctness property introduced by this spec SHALL have a property test in a `*.prop.test.ts` file.
2. Example tests SHALL prove RulePolicy equivalence, round replay, coverage counts, Pareto dominance and the seed-1818 registry-review acceptance case.
3. `npx vitest run` SHALL run once and pass without watch mode.
4. `npm run build:site` SHALL build both apps.
5. `npm run report` SHALL write a deterministic report containing the baseline round, coverage, defenses and the post-defense round.
6. The README's Kiro write-up SHALL record which parts were built through this spec, what the hooks did and any property-test failure that changed the implementation.

## Hackathon alignment

| Kiroween requirement or criterion | Evidence this spec requires |
|---|---|
| Skeleton Crew: one flexible template | DecisionPolicy + World + Arena_Round + shrink + pricing in `packages/core` |
| Two distinct applications | Igor single-record arena and Salt Circle multi-record arena in separate app folders |
| Kiro use | Requirements, design and tasks in `.kiro/specs/adversarial-arena/`; steering and hooks remain committed |
| Potential impact | Measures harmful allowed outcomes and honest-user friction for real decision-policy classes |
| Technological implementation | Deterministic generation, policy abstraction, stateful sequences, shrinking, coverage, Pareto frontier, property tests |
| Design | Halloween metaphors paired with plain meanings and accessible interaction |
| Innovation | Counterexample-guided attacker/defender loop instead of replaying a fixed test list |
| Presentation | One counterexample travels from monster to autopsy, ward, re-attack and crypt |

## Submission readiness outside this spec

The project still needs the following submission items, which code cannot prove:

- Confirmation that the project was started during the eligible submission period.
- A public GitHub URL whose About section exposes the MIT license.
- A live app URL.
- A public YouTube demo under three minutes.
- Any bonus-prize eligibility evidence supplied by the entrant.
