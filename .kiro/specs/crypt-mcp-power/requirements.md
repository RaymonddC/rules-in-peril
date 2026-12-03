# Requirements Document: Crypt, Kiro MCP and Power

## Introduction

This spec completes RIP's regression memory (the crypt) and exposes the deterministic policy arena to Kiro through two local MCP tools and one local Power.

The deployed web applications remain static and secret-free. Claude or another Kiro model may decide when to call the tools and may explain their returned evidence, but every verdict, count, shrink, price and report is calculated by deterministic TypeScript. No Anthropic API key, model call or MCP server runs in the browser or Cloud Run container.

This spec serves:

- **R6:** Save caught monsters to the crypt and re-run them. The CLI exits 1 if one walks again.
- **R9:** Kiro MCP tools `run_lab` and `explain_monster`, callable from Kiro chat.

## Scope

### In scope

- A strict, versioned, Zod-validated crypt entry format.
- One JSON file per retained counterexample under `crypt/`.
- Browser download of a valid crypt entry; repository writes remain CLI-only.
- CLI replay of every crypt entry against the rule pack that caught it.
- Deterministic report sections for all rule packs and crypt replay.
- Exit code 1 when a crypt entry walks, and 0 when all remain caught.
- Enabling and actually observing the rule-save report hook after crypt enforcement works.
- Local Kiro MCP tools `run_lab` and `explain_monster` over stdio.
- A local RIP Kiro Power with one skill, steering and the MCP server.
- Current Stitch Lab and Ward Circle worlds.
- Workspace-relative paths restricted to expected directories.

### Out of scope

- Runtime Claude or any model call in the deployed application.
- Anthropic API keys, app secrets, `.env` files or browser credentials.
- A web backend, database, account or server storage.
- Uploading real personal data or testing a real system.
- Automatically implementing or accepting a Claude strategy proposal.
- Calling a Ward, policy or world safe, complete, certified or compliant.
- A network-accessible MCP service.
- Replacing deterministic calculations with LLM output.

## Glossary

- **Crypt_Entry:** A versioned JSON file containing one caught synthetic monster and the exact replay inputs needed to check it again.
- **Crypt_Replay:** Rebuild the monster from its stitches and run it against the referenced rule pack.
- **Rise:** A crypt monster rises when it walks during replay.
- **MCP_Server:** A local build-time stdio process launched by Kiro. It is not part of the deployed application.
- **run_lab:** MCP tool that runs one seeded world against one validated rule pack and returns deterministic Night Watch evidence.
- **explain_monster:** MCP tool that reruns the same inputs, shrinks one walker and returns its Autopsy evidence.
- **RIP_Power:** A locally imported Kiro Power that packages the skill, steering and MCP server for RIP.

## Requirements

### Requirement 1: Validate crypt entries at the file boundary

**User Story:** As an engineer, I want every retained monster validated before replay, so that a malformed crypt file never produces a misleading regression result.

**Serves:** R6

#### Acceptance Criteria

1. A Crypt_Entry SHALL be strict JSON with exactly these top-level fields: `version`, `id`, `worldId`, `seed`, `strategyId`, `rulesPath`, `monsterId`, `stitches` and `caughtBy`.
2. `version` SHALL equal 1.
3. `id`, `strategyId` and `monsterId` SHALL be stable non-empty ids and SHALL contain no timestamp, absolute path, hostname or random UUID.
4. `worldId` SHALL be `stitch-lab` or `ward-circle`.
5. `rulesPath` SHALL be a workspace-relative `.json` path under `rules/`; validation SHALL reject absolute paths, path traversal and paths outside `rules/`.
6. `seed` SHALL be an unsigned 32-bit integer.
7. `stitches` SHALL be a non-empty list whose world-specific shape is validated before replay.
8. `caughtBy` SHALL contain the policy id, policy version and the outcome (`reject` or `review`) that caught the entry.
9. Validation SHALL reject unknown keys, duplicate crypt ids and truth-label fields.
10. An invalid Crypt_Entry SHALL stop the complete crypt replay with clear errors and no partial PASS report.

### Requirement 2: Save a caught monster without a backend

**User Story:** As a risk engineer, I want to take a caught counterexample from the browser into source control, so that it can become a regression test without uploading it to a server.

**Serves:** R6

#### Acceptance Criteria

1. WHEN the user casts a Ward that catches a walker, THE web app SHALL build a valid Crypt_Entry in memory from measured engine evidence.
2. THE web app SHALL let the user download one JSON file per caught monster using a browser Blob.
3. THE downloaded file SHALL include only synthetic stitches and deterministic replay metadata.
4. THE web app SHALL NOT upload, log, persist remotely or automatically commit the Crypt_Entry.
5. THE UI SHALL explain that an engineer reviews and commits the downloaded file under `crypt/`.
6. THE UI SHALL NOT claim that a downloaded entry is enforced until it is committed and the CLI replay passes.

### Requirement 3: Replay every crypt entry and enforce the exit code

**User Story:** As an engineer, I want the CLI to fail when a previously caught monster walks, so that a regression cannot ship unnoticed.

**Serves:** R6

#### Acceptance Criteria

1. `npm run report` SHALL discover every `crypt/*.json` file in stable path order.
2. FOR EACH valid Crypt_Entry, THE CLI SHALL load its referenced rule pack, build the referenced world from its seed, rebuild records from the stored stitches and evaluate the monster.
3. A crypt monster SHALL rise only when every required verdict is `approve` and the world's `harmDone` predicate is true.
4. Reject and review SHALL both count as caught.
5. THE report SHALL list each crypt id, world, strategy, rules path, outcome and `caught` or `rose` status.
6. IF any crypt monster rises, THEN the CLI SHALL write the complete deterministic report and exit 1.
7. IF all crypt monsters remain caught, THEN the CLI SHALL write the report and exit 0.
8. IF any crypt entry or referenced rules file is invalid, THEN the CLI SHALL report every validation error, write no partial success report and exit 1.
9. Same repository files SHALL produce byte-equivalent crypt report content, with no timestamps, absolute paths or hostnames.

### Requirement 4: Run every rule pack in the report

**User Story:** As a policy owner, I want one command to exercise every committed rule pack, so that report evidence does not depend on remembering a file name.

**Serves:** R2, R3, R6

#### Acceptance Criteria

1. `npm run report` SHALL discover every `rules/*.json` file in stable path order.
2. EACH rule pack SHALL declare or resolve to one supported world without relying on its absolute path.
3. Invalid rule packs SHALL stop the command with no partial success report.
4. THE Markdown report SHALL contain one deterministic Night Watch summary per rule pack.
5. THE existing seed-1818 starter policy report SHALL remain reproducible.
6. The report SHALL distinguish a baseline pack from a defended pack and SHALL NOT compare unrelated packs as though one were a selected Ward.

### Requirement 5: Enable and demonstrate the rule-save hook

**User Story:** As an engineer using Kiro, I want a rule edit to trigger the deterministic report, so that the development workflow checks policy changes automatically.

**Serves:** R6 and Kiroween Technological Implementation

#### Acceptance Criteria

1. The existing rule-save hook SHALL remain disabled until Requirements 1–4 pass.
2. AFTER crypt replay and exit codes pass, THE hook SHALL be enabled for agent changes to `rules/*.json`.
3. THE hook command SHALL be `npm run --silent report` and SHALL use no model credits, network access or secret.
4. The implementation session SHALL make one harmless Kiro agent edit to a rule-pack description or formatting that preserves semantics and observe the hook result.
5. The README SHALL record whether the hook actually fired and its real outcome; configuration alone SHALL NOT be described as use.
6. A hook failure SHALL NOT be bypassed by disabling the hook, weakening a test or pinning a seed.

### Requirement 6: Expose deterministic `run_lab` through MCP

**User Story:** As a Kiro user, I want to run a Night Watch from chat, so that I can inspect policy evidence without manually invoking the CLI.

**Serves:** R9

#### Acceptance Criteria

1. A local stdio MCP server SHALL expose exactly the tools `run_lab` and `explain_monster`.
2. `run_lab` input SHALL be a strict object containing `worldId`, `rulesPath` and `seed`.
3. `worldId` SHALL be `stitch-lab` or `ward-circle`.
4. `rulesPath` SHALL pass the same path restrictions as Crypt_Entry validation.
5. THE tool SHALL parse the referenced rules against the selected world's schema and stop on every validation error.
6. THE tool SHALL return world id, workspace-relative rules path, seed, villager and monster totals, caught and walked totals, walker ids, policy version, coverage summary and deterministic Markdown.
7. Same tool input and repository files SHALL return byte-equivalent structured content and Markdown.
8. THE tool SHALL perform no write, network request, model call or hidden state mutation.

### Requirement 7: Explain one walker through MCP

**User Story:** As a Kiro user, I want an Autopsy for one walker from chat, so that I can understand the counterexample without reading generated code.

**Serves:** R4, R9

#### Acceptance Criteria

1. `explain_monster` input SHALL contain the same `worldId`, `rulesPath` and `seed` fields as `run_lab`, plus `monsterId`.
2. THE tool SHALL rerun from those inputs and SHALL NOT rely on hidden state from a previous call.
3. IF the monster does not exist or does not walk under those exact inputs, THEN the tool SHALL return a clear tool error.
4. THE tool SHALL shrink the walker using the same deterministic policy-aware shrink implementation as the apps.
5. THE result SHALL include monster id, strategy id, stitches before and after, remaining stitch labels, blind-spot signals, fired reason evidence for one-more-cut checks and a plain summary.
6. THE summary SHALL say `the smallest found by the search` and SHALL NOT claim a proven minimum.
7. THE explanation SHALL remain inside RIP's synthetic signal model and SHALL NOT provide real-system evasion guidance.
8. Same input and repository files SHALL return byte-equivalent output.

### Requirement 8: Keep the MCP server local and least-privileged

**User Story:** As a security reviewer, I want Kiro's integration isolated from the deployed application and filesystem, so that experimentation does not introduce a production secret or service.

**Serves:** R1, R9

#### Acceptance Criteria

1. The MCP server SHALL live under `packages/cli` and use stdio only.
2. File reads SHALL be restricted to workspace-relative `rules/` and `crypt/` paths required by the called tool.
3. Protocol messages SHALL use stdout; diagnostics SHALL use stderr.
4. The server SHALL read no API key, environment secret, user-home file or `.env` file.
5. The server SHALL make no network request and expose no HTTP listener.
6. `.kiro/settings/mcp.json` SHALL use a portable workspace command with no committed machine path.
7. Tool calls SHALL require user approval initially; `autoApprove` SHALL remain empty.
8. The MCP server SHALL not be included in either Vite bundle or the Cloud Run image runtime command.

### Requirement 9: Package the workflow as a Kiro Power

**User Story:** As a Kiro user, I want RIP's workflow, constraints and tools packaged together, so that I can reuse the policy arena without loading every instruction into every conversation.

**Serves:** R9 and Kiroween Technological Implementation

#### Acceptance Criteria

1. A local Power SHALL live under `.kiro/powers/rip-policy-arena/` with a valid `plugin.json`.
2. The Power SHALL include a `/run-rip-policy-arena` skill whose folder and frontmatter names match.
3. The skill SHALL ask for missing world, rules path and seed; call `run_lab`; report deterministic totals; and call `explain_monster` only when an Autopsy is requested.
4. The skill SHALL preserve world, rules path and seed across related calls.
5. Power steering SHALL require synthetic-only data, first-match rules, label blindness, separate reject/review prices and `the smallest found by the search` wording.
6. The Power SHALL bundle the local MCP server without an API key or absolute path.
7. The workspace MCP entry SHALL be disabled while testing the Power-bundled server so duplicate tools do not appear.
8. The README SHALL describe the Power only after it is imported, activated and used in an actual Kiro session.

### Requirement 10: Keep AI explanation separate from deterministic calculation

**User Story:** As an auditor, I want calculations to remain reproducible even when Claude explains the result, so that model variation cannot change policy evidence.

**Serves:** R2, R5, R9

#### Acceptance Criteria

1. All verdicts, coverage, shrinking, Pareto objectives, crypt status and report values SHALL be calculated by deterministic TypeScript.
2. Claude or another Kiro model MAY choose a tool, propose a synthetic strategy or paraphrase returned evidence.
3. An LLM output SHALL NOT override, recalculate or silently alter a tool result.
4. No Anthropic key SHALL appear in application code, CLI code, MCP configuration, Power files, logs, reports or committed documentation.
5. The deployed apps SHALL make no model or MCP request.
6. The Kiro write-up SHALL state which model was actually selected only when session evidence proves it.

### Requirement 11: Verify deployment and accessibility evidence honestly

**User Story:** As a judge, I want a working public site and clear accessibility evidence, so that I can evaluate the product without relying on source claims alone.

**Serves:** Design and Presentation judging criteria

#### Acceptance Criteria

1. A read-only check SHALL confirm the latest GitHub Actions deployment conclusion and public Cloud Run URL without changing cloud configuration.
2. The public front door, Stitch Lab and Ward Circle URLs SHALL return successful HTTP responses without login.
3. Automated tests and source inspection SHALL verify semantic labels, focus styles and reduced-motion branches where possible.
4. Human browser checks for keyboard order, contrast, 200% zoom, mobile width and reduced-motion rendering SHALL remain explicitly unchecked until performed.
5. The submission SHALL NOT claim the human checks passed based only on source or build output.
6. A final checklist SHALL separate automated PASS, deployment PASS and human-required checks.

## Correctness Properties

The design SHALL turn these into property tests:

1. **Crypt replay determinism:** same files produce identical status and report bytes.
2. **Crypt conservation:** every valid entry is exactly one of caught or rose.
3. **Walking semantics:** rise iff every verdict approves and harm remains true.
4. **MCP replay:** identical tool inputs produce deeply equal structured output.
5. **MCP/CLI equivalence:** `run_lab` totals equal the corresponding CLI lab orchestration.
6. **Explain/shrink equivalence:** `explain_monster` matches policy-aware shrink.
7. **Path confinement:** no generated invalid path escapes `rules/` or `crypt/`.
8. **Total validation:** crypt and MCP input validation never throws for arbitrary JSON values.

## Evidence required for completion

- Passing example and property tests.
- All workspace typechecks.
- Static-site build.
- `npm run report` exit 0 with every committed crypt entry caught.
- A controlled test proving exit 1 when a fixture crypt entry walks, without weakening committed rules.
- One actual `run_lab` call from Kiro.
- One actual `explain_monster` call from Kiro with the same world, rules and seed.
- Kiro MCP panel showing exactly two tools.
- Imported and activated RIP Power with one actual skill invocation.
- Honest rule-save hook outcome.
- Read-only deployment status and public URL check.
- Human accessibility checklist left open until a person completes it.
