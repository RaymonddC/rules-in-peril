# Kiro custom-agent review record

The adversarial-arena implementation was reviewed by three read-only Kiro workspace agents. Their full outputs remain in the exported Kiro session; this file records which findings were accepted, corrected or deferred. A finding is not hidden merely because it was not part of this spec.

## Agents invoked

- **Monster Doctor** reviewed synthetic strategy identity, determinism, harm predicates, schema fit and shrink semantics.
- **Grave Warden** reviewed Ward gap closure, separate villager prices, all five Pareto objectives, residual-walker labels and evidence.
- **Crypt Auditor** reviewed requirements, source boundaries and validation claims. Its approved validation commands did not run because its shell used PowerShell wrappers blocked by the machine execution policy. The parent Kiro session runs the same validations through Windows `.cmd` shims.

## Accepted and corrected findings

| Finding | Decision | Correction and proof |
|---|---|---|
| Some generated Salt Circle `split-refund` monsters totaled less than the harm line. | Accepted | Variant amounts now use `ceil(harmLine / actionCount)` through $500. A test checks every generated monster satisfies `harmDone`. |
| Igor treated an empty stitch set as harmful because `registry = not_found`. | Accepted | Igor harm now requires a non-matching registry and `docScore > 0`. Tests cover empty and name-only stitch sets. |
| A `ring` strategy could be generated without a shared device or address. | Accepted | Ring generation now always produces `deviceIds24h >= 3`; a strategy-meaning test checks every ring. |
| Autopsy guessed the catching rule from display text. | Accepted | It now rebuilds the record, evaluates RulePolicy and uses the fired `reasonId`; if the policy approves but harm disappears, it says `Harm stops`. Adapter tests check the actual reasons for monster #17. |
| Report omitted rejection/review deltas for Wards A and C. | Accepted | Every Ward row now shows total rejected/reviewed and both baseline deltas. |
| `Frontier · complete` could be read as a broad safety claim. | Accepted | Reports and screens now say `zero residual walkers` for the measured Night Watch. Positive residuals remain `incomplete`. |
| Igor deep links could show hand-written sample evidence as if measured. | Accepted | Routes that require evidence return to Start until a real Night Watch exists; `useRun` no longer falls back to `sampleRun`. |
| The Crypt screen claimed active exit-1, hook and pull-request enforcement that do not exist. | Accepted | The screen now labels itself an illustrative preview, states what `npm run report` does today, and says crypt enforcement is planned. The crypt-mcp-power spec later replaced the preview with real crypt entries and replay. |
| Core contained app-specific names in comments and property fixtures. | Accepted | Core wording and fixture strategy ids are application-neutral. |
| Shrink properties repeated one fixed input while varying an unused seed. | Accepted | The seed now changes scores, stitch order, zone and single/multi-record shape before all four properties run. |
| Defense evaluation did not prove replay equality or complete input immutability. | Accepted | The property now replays every evaluation, compares serializable evidence byte-for-byte, and snapshots schema, members, rules, baseline and defense input. |
| Salt Circle Wards had no villager price. | Accepted before agent review and confirmed | The world now generates legitimate cumulative refunds below the harm line. Ward A blocks them; Ward B sends them to review. |

## Deferred findings

| Finding | Why deferred | Required follow-up |
|---|---|---|
| Schema tests should validate exact keys, types, finite numbers, enum membership and arbitrary stitch-removal rebuilds. | Broader world property suite; not required to correct the concrete strategy bugs above. | Add world-specific `*.prop.test.ts` before submission if time permits. |
| Arena policy ids can contain caller-supplied path-like or timestamp-like text. | Current policies use committed stable ids, but the generic contract should enforce evidence-safe ids. | Add constructor validation and boundary examples before accepting third-party policy adapters. |
| Crypt persistence, replay, hook enablement and CLI exit 1 are not implemented. | Belongs to the separate crypt-and-cli requirement (R6), not the arena spec. | Closed by the crypt-mcp-power spec: crypt entries, replay and CLI exit 1 are implemented and tested. The hook is enabled but a run has not been observed. |
| Full keyboard, contrast, reduced-motion and under-three-minute evidence needs a browser and recording. | Cannot be established by source review alone. | Complete the manual checklist and demo recording in final validation. |
| Custom-agent audit commands failed under PowerShell execution policy. | Agent permissions correctly prevented alternate shell workarounds. | Parent session records the `.cmd`-based one-shot results; do not claim the auditor ran them. |

## Limits

The custom agents are reviewers, not a security certification. Their findings and passing tests show what was inspected. They do not prove exhaustive attack coverage, a globally minimal counterexample, policy safety or compliance.
