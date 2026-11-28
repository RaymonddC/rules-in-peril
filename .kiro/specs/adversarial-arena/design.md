# Design Document: Adversarial Policy Arena

## Overview

The arena turns RIP's existing one-shot world run into a reproducible attacker-versus-defender loop without discarding the working rule engine.

The change has four layers:

1. **Policy contract.** `DecisionPolicy` is the internal defender interface. `RulePolicy` adapts the existing ordered `RuleSet` without changing its behavior.
2. **Evidence.** A policy evaluation includes a trace of reasons reached and fired. A world labels every monster with an attack strategy. The arena aggregates rule, signal and strategy coverage.
3. **Defense loop.** A baseline Night Watch (arena round) and a post-defense Night Watch run on the same seeded world. Candidate Wards (defenses) are measured and marked as Pareto-frontier or dominated.
4. **Presentation.** Igor and Salt Circle expose the same loop with Halloween labels paired with plain technical meanings.

The user-facing boundary remains `rules.json`. This spec does not execute uploaded code. The generalized policy interface is internal proof that the Skeleton Crew can host another deterministic policy implementation later.

The existing APIs remain valid:

```ts
runWorld(world, ruleSet, seed)
priceFixes(world, report, ruleSet, fixes, seed)
shrink(world, monster, ruleSet)
```

They become compatibility wrappers over the policy-aware implementation. Existing screens keep working while their view adapters gain arena data.

## Architecture

```text
rules.json
    │ parseRules
    ▼
 RuleSet ── rulePolicy() ───────────────┐
                                       │ defender
seed ── World ── villagers + monsters ─┼─ runArenaRound ─▶ ArenaRound
          │             │ strategyId   │                    │
          │             └──────────────┘                    ├─ report
          │                                                 ├─ coverage
          ├─ records(stitches)                              └─ policy evidence
          └─ harmDone(records)

walker ── shrinkPolicy() ─▶ minimal counterexample ─▶ blind spot

proposed rules ── evaluateDefenses() ─▶ DefenseEvaluation[]
                                           │
                                           └─ paretoFrontier()

selected defense ── prepend rule ── runArenaRound(same world, same seed)
                                     │
                                     └─ ArenaTrace: baseline + defended round
```

Halloween presentation:

```text
Raise the monsters       generate the seeded attackers
Night Watch              one reproducible arena round
Autopsy                  shrink and explain a counterexample
Ward                     proposed policy defense
Re-run the haunting      run the same attackers against the new policy
Crypt                    retained regression counterexamples
```

## Components and Interfaces

### 1. Decision policy

Files:

```text
packages/core/src/policy/types.ts
packages/core/src/policy/rule-policy.ts
packages/core/src/policy/index.ts
```

```ts
export interface PolicyContext {
  /** Zero-based position inside a member's record sequence. */
  readonly recordIndex: number;
  /** Earlier outcomes in the same member sequence. No member id or truth label. */
  readonly previousOutcomes: readonly Outcome[];
}

export interface PolicyTraceEntry {
  readonly reasonId: string;
  readonly reached: boolean;
  readonly fired: boolean;
}

export interface PolicyVerdict extends Verdict {
  /** Stable id of the reason that fired; null for the policy default. */
  readonly reasonId: string | null;
  /** Stable trace in policy order. */
  readonly trace: readonly PolicyTraceEntry[];
}

export interface DecisionPolicy {
  readonly id: string;
  /** Stable, deterministic version derived from policy content. */
  readonly version: string;
  /** Every stable reason id the policy can report, in policy order. */
  readonly reasonIds: readonly string[];
  /** Signals this policy reads, sorted with no duplicates. */
  readonly readSignals: readonly string[];
  evaluate(signals: Signals, context: PolicyContext): PolicyVerdict;
}
```

The interface deliberately omits:

- member id,
- truth label,
- World,
- Monster and Villager,
- clock, randomness, locale and I/O.

A policy can use the record and deterministic context. Salt Circle currently puts `runningTotal` in each record, so it does not need hidden world state.

### 2. RulePolicy adapter

```ts
export function rulePolicy(ruleSet: RuleSet, id?: string): DecisionPolicy;
```

Behavior:

- `id`: caller value or `rules`.
- `version`: a small pure TypeScript FNV-1a hash of a canonical serialization of each rule's id, conditions and outcome. It is evidence identity, not a security hash.
- `reasonIds`: rule ids in order.
- `readSignals`: existing `signalsRead(ruleSet)`.
- `evaluate`: scans rules in order. Each examined rule has `reached: true`; the first match has `fired: true`; rules below it have `reached: false`. Default approve has `reasonId: null`.
- `ruleId` in the returned `Verdict` remains the fired rule id, preserving existing consumers.

Equivalence property:

```text
for any valid RuleSet and Signals:
  rulePolicy(ruleSet).evaluate(...).outcome/ruleId
  == evaluate(ruleSet, signals).outcome/ruleId
```

### 3. World strategy identity

`Monster<S>` gains:

```ts
readonly strategyId: string;
```

Every world supplies it when generating a monster.

- Igor: six ids already named in `product.md`.
- Salt Circle: `split-refund` for the canonical breach; generated variants may use the same strategy.
- Core test world: neutral `single-record` and `multi-record` strategies.

`strategyId` is metadata outside `signals`. A policy never receives it, preserving label blindness.

### 4. Policy-aware world run

Files:

```text
packages/core/src/arena/run-policy-world.ts
packages/core/src/arena/types.ts
```

```ts
export interface PolicyRecordVerdict extends RecordVerdict {
  readonly reasonId: string | null;
  readonly trace: readonly PolicyTraceEntry[];
}

export function runPolicyWorld<S>(
  world: World<S>,
  policy: DecisionPolicy,
  seed: number,
): RunReport<S>;
```

`RunReport` gains policy traces without removing its current fields. `runWorld` becomes:

```ts
export function runWorld<S>(world: World<S>, ruleSet: RuleSet, seed: number) {
  return runPolicyWorld(world, rulePolicy(ruleSet), seed);
}
```

For a multi-record member, the runner evaluates records in order and passes prior outcomes in `PolicyContext`. The member is caught by its first non-approve record, preserving current report semantics.

### 5. Coverage

```ts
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
```

Aggregation rules:

- A reason is **reached** whenever its condition was evaluated for a record.
- A reason is **fired** whenever it produced that record's verdict.
- Signals come from every key in `world.schema`, sorted. `read` is membership in `policy.readSignals`.
- Strategies preserve first-generation order. Counts come from all monsters, caught monsters and walkers.

Coverage is evidence of execution, not proof. The report and UI include this sentence:

> Coverage shows what this Night Watch exercised; it does not prove the policy safe or the attack space complete.

### 6. Arena rounds and traces

```ts
export interface ArenaRound<S> {
  readonly round: number;
  readonly seed: number;
  readonly policy: { readonly id: string; readonly version: string };
  readonly report: RunReport<S>;
  readonly coverage: ArenaCoverage;
  readonly deltaFromBaseline: {
    readonly walkers: number;
    readonly villagersRejected: number;
    readonly villagersReview: number;
  } | null;
}

export interface ArenaTrace<S> {
  readonly seed: number;
  readonly rounds: readonly ArenaRound<S>[];
}

export function runArenaRound<S>(
  world: World<S>,
  policy: DecisionPolicy,
  seed: number,
  round?: number,
  baseline?: ArenaRound<S>,
): ArenaRound<S>;

export function makeArenaTrace<S>(
  baseline: ArenaRound<S>,
  defended?: ArenaRound<S>,
): ArenaTrace<S>;
```

The trace contains no dates, paths or generated ids. Two runs from the same inputs deep-equal.

### 7. Policy-aware shrink

The generic implementation becomes:

```ts
export function shrinkPolicy<S>(
  world: World<S>,
  monster: Monster<S>,
  policy: DecisionPolicy,
): ShrinkResult<S>;
```

The existing `shrink(world, monster, ruleSet)` wraps `rulePolicy(ruleSet)`. Blind spots use `policy.readSignals` instead of reaching into RuleSet.

The greedy algorithm and its guarantees do not change.

### 8. Defense evaluation and Pareto frontier

Files:

```text
packages/core/src/defense/types.ts
packages/core/src/defense/evaluate-defenses.ts
packages/core/src/defense/pareto.ts
```

The submission still proposes rule defenses, because JSON rules are the user-facing policy:

```ts
export interface ProposedDefense {
  readonly id: string;
  readonly label: string;
  readonly rule: Rule;
}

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
  readonly dominatedBy: readonly string[];
}
```

```ts
export function evaluateDefenses<S>(
  world: World<S>,
  baseline: ArenaRound<S>,
  baseRuleSet: RuleSet,
  defenses: readonly ProposedDefense[],
): readonly DefenseEvaluation<S>[];
```

For each defense:

1. Prepend the defense rule to the current rules.
2. Create a RulePolicy with a deterministic version.
3. Run the same world and seed.
4. Count conditions (one for a simple rule, `all.length` for a compound one).
5. Count signals in the defense that the base policy did not read.
6. Calculate the Pareto frontier.

Dominance, with every objective minimized:

```text
A dominates B iff:
  A <= B on every objective
  AND A < B on at least one objective.
```

This treats review and rejection as distinct costs. The arena does not choose between two frontier defenses. The user chooses based on policy preference.

Compatibility:

```ts
priceFixes(...)
```

maps the richer defense evaluations back to today's `PricedFix` shape.

### 9. Report format

`formatArenaTrace(trace)` adds deterministic Markdown sections:

```text
# RIP Night Watch
Seed 1818

## Round 0 — Baseline policy
- 46 monsters walked
- 5 villagers rejected
- 47 villagers sent to review

### Coverage
- Rules reached: 7/7
- Signals read: 7/12
- Strategies exercised: 6/6

## Wards (candidate defenses)
...

## Round 1 — Ward B
- 0 monsters walked (−46)
- 4 villagers rejected (−1)
- 125 villagers sent to review (+78)
```

The existing `formatReport(report)` remains available.

### 10. App view adapters

#### Igor

View types gain:

```ts
interface CoverageView { ... }
interface NightWatchView { ... }
interface Fix { onParetoFrontier: boolean; dominatedBy: string[]; ... }
interface LabRun { nightWatches: NightWatchView[]; coverage: CoverageView; ... }
```

Screen changes:

- **Start:** kicker becomes "Igor · an adversarial arena for sign-up policies". Existing source choices remain.
- **Lab:** title block shows "Night Watch 1 · Attacker versus baseline policy" and a compact coverage panel.
- **Autopsy:** unchanged structure; first copy defines a counterexample and repeats "smallest found by the search".
- **Close the gap:** heading becomes "Cast a ward. See what it costs." Each fix shows `Frontier` or `Dominated` with accessible explanatory text. Selection creates the second round in the adapter.
- **Crypt:** shows Night Watch 2 delta before the tombstones. The crypt remains a visual demo until the crypt-and-cli spec completes persistence and exit codes.

The demo monster #17 is placed first in the walkers list so the Lab CTA, Autopsy and Close the gap all follow one monster.

#### Salt Circle

- The computed guardrail remains the source of truth. Scaffold guardrails are removed from technical counts or explicitly labelled examples; they may not look like engine evidence.
- Circle screen gains "Night Watch 1" and strategy/signal coverage.
- Replay screen calls the selected defense a Ward, shows whether it is on the Pareto frontier, and shows a deterministic post-defense rerun.

### 11. Halloween language and accessibility

The theme is functional:

| Theme | Plain meaning shown on first use |
|---|---|
| Raise the monsters | Generate synthetic attacks |
| Night Watch | One reproducible attack/defense round |
| Autopsy | Reduce and explain a counterexample |
| Ward | Candidate policy defense |
| Crypt | Retained regression counterexamples |

Implementation rules:

- Plain meaning is visible text, not hover-only help.
- Existing semantic headings, buttons, links and keyboard tabs remain.
- Animations continue to respect `prefers-reduced-motion`.
- Status is not communicated by color alone; badges contain text.
- Screen readers receive the technical outcome and counts, not decorative monster descriptions alone.

## Data Flow

### Baseline

```text
rules input
  → parseRules
  → RuleSet
  → rulePolicy
  → runArenaRound(world, policy, seed)
  → report + coverage
  → walkers
  → shrinkPolicy(each walker)
  → autopsy + blind spots
  → evaluateDefenses
  → defense cards + Pareto frontier
```

### Selected defense

```text
user selects Ward B
  → prepend Ward B rule
  → rulePolicy(new RuleSet)
  → runArenaRound(same world, same seed, round 1, baseline)
  → Night Watch 2 and delta
  → caught counterexamples shown in crypt
```

## Correctness Properties

### Property 1: RulePolicy equivalence

*For any* valid RuleSet and fitting Signals, RulePolicy returns the same outcome and rule id as the existing `evaluate` function.

**Validates:** 1.2, 1.3, 1.5

### Property 2: Policy label blindness

*For any* DecisionPolicy evaluation, changing member id, strategy id or truth label outside the Signals and PolicyContext cannot change the verdict because those values are absent from the interface.

A compile-time interface test and behavioral test on equal Signals prove the boundary.

**Validates:** 1.4

### Property 3: Round replay

*For any* generated test world, policy and seed, running an arena round twice produces deeply equal round data and equal formatted Markdown.

**Validates:** 2.4, 2.5, 8.5

### Property 4: Coverage conservation

*For any* arena round:

- for each strategy, `caught + walked = generated`;
- the sum of `generated` over strategies equals total monsters;
- each reason id appears once in reason coverage;
- each world schema signal appears once in signal coverage.

**Validates:** 4.1–4.4

### Property 5: Pareto dominance is sound

*For any* finite list of defense objective vectors, every defense marked dominated has at least one named dominator that is no worse on all objectives and better on at least one. No frontier defense has such a dominator.

**Validates:** 5.2, 5.3

### Property 6: Defense does not mutate baseline

*For any* RuleSet and proposed defense, evaluating the defense leaves the base RuleSet, baseline ArenaRound and World unchanged.

**Validates:** 2.2, 5.1

### Existing carried properties

- First match wins.
- Reject on top is safe.
- Shrink keeps walking.
- Shrink never adds.
- Shrink is locally smallest.
- Same seed and policy produce the same report.

## Error Handling

- `parseRules` remains the only boundary for uploaded rules. Invalid rules return all validation errors and do not run an arena round.
- The current fallback from invalid custom rules to `sampleRun` is removed. Showing a successful sample after validation failure is misleading. The UI keeps the user on Start and shows the parse errors.
- A DecisionPolicy reason id must be stable and unique. Construction rejects duplicates.
- A monster without a strategy id cannot be constructed after the required type change.
- A policy that reads a signal absent from a record fails with the member record position, as the rule engine does today.
- An empty defense list returns an empty frontier.

## Testing Strategy

### Property tests

Files:

```text
packages/core/src/policy/rule-policy.prop.test.ts
packages/core/src/arena/arena.prop.test.ts
packages/core/src/defense/pareto.prop.test.ts
```

At least 100 runs per property. Reuse the small neutral core test world and the fast rule arbitraries.

### Example tests

- RulePolicy traces an early fired rule and marks lower rules unreached.
- Default approve has null reason id.
- Multi-record PolicyContext contains prior outcomes in order.
- Coverage values for a hand-built world match exact counts.
- Two objective vectors demonstrate dominance; two show a real trade-off and both remain on the frontier.
- Seed 1818: registry review leaves zero walkers and at most 1% of villagers rejected.
- Igor exposes all six strategies.
- Salt Circle exposes `split-refund`, and the running-total signal is unread by the baseline guardrail.
- Invalid custom rules never display sample results as if they were the requested run.

### Required commands

```text
npx vitest run
npm run build:site
npm run report
```

All run once, never in watch mode.

## Migration Plan

The work is split so the repo stays runnable after each task:

1. Add policy types and RulePolicy with equivalence tests. No callers change.
2. Add `strategyId` to Monster and update the three worlds (core test world, Igor, Salt Circle).
3. Add policy-aware runner, coverage and ArenaRound. Keep `runWorld` as a wrapper.
4. Add policy-aware shrink wrapper. Keep `shrink` unchanged publicly.
5. Add defense evaluation and Pareto frontier. Keep `priceFixes` as a wrapper.
6. Add arena report and CLI output.
7. Update Igor adapter and screens.
8. Update Salt Circle adapter and screens; remove misleading scaffold evidence.
9. Update README, technical depth and Kiro write-up with results that actually occurred.

No data migration or server change exists.

## Security and Privacy

- Worlds remain synthetic-only.
- Rules loaded by a user remain in the browser tab.
- No uploaded code is executed.
- No network request is added.
- Attack strategies describe synthetic signals and policy behavior only, not steps for evading a real system.
- Strategy ids and truth labels remain outside policy inputs.

## Hackathon Alignment

### Skeleton Crew

The technical proof is the shared contract, not merely shared styling:

```text
packages/core: DecisionPolicy + World + ArenaRound + coverage + shrink + defense
apps/igor: one-record identity arena
apps/salt-circle: multi-record action-sequence arena
```

### Kiro

This spec is the first new feature after the initial engine intended to follow the complete workflow:

```text
requirements.md → design.md → tasks.md → implementation → hook validation
```

The implementation task list will record the exact tests and builds. The README will credit Kiro only with work performed through this workflow.

### Presentation

The full demo path is one sentence:

> Raise synthetic monsters, watch one walk through the defender, perform its autopsy, cast a costed ward, re-run the haunting, and bury the counterexample in the crypt.
