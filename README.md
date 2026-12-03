# RIP: Rules In Peril

Find the smallest monster that walks past your rules, before the fraudsters do.

RIP is a deterministic attacker-versus-defender arena for decision policies. Synthetic worlds raise harmful counterexamples, the engine shrinks each walker to the smallest found by the search, candidate Wards are ranked by residual attacks and villager cost, and a second Night Watch re-runs the same haunting. Two apps run on one skeleton:

- **Stitch Lab** (`apps/igor`) attacks sign-up policies with identities stitched from borrowed and invented parts.
- **Ward Circle** (`apps/salt-circle`) attacks AI-agent guardrails with stateful action sequences.

Kiroween 2026, category Skeleton Crew. The plan of record is the deck in [docs/](docs/).

All data is synthetic. Stitch Lab's people live in Vesper, a fictional country, and the signals are a generic model, not any vendor's data.

**Status:** the arena engine, both worlds, both Halloween apps, the CLI report, crypt replay and a local MCP server run, with 183 passing tests and all workspace typechecks green. With seed 1818, Stitch Lab catches 75 of 120 monsters; all 45 walkers shrink to 2 stitches; 5 of 880 villagers are rejected (0.6%). Ward B (`rules/starter-fintech-ward-b.json`) catches all 120 while rejecting 4 villagers and reviewing 125. Ward Circle finds the four-$499 split-refund counterexample and prices cumulative defenses against legitimate tasks. `npm run report` replays every file in `crypt/` and exits 1 if one walks again; the committed crypt holds monster #17, caught by Ward B's `registry-mismatch-review` rule.

**Technical depth:** [docs/technical-depth.md](docs/technical-depth.md) covers the method (property-based testing and delta debugging), how each app maps to NIST SP 800-63A-4 and the OWASP Top 10 for LLM Applications, measured fix prices, and the limits.

## How it is built

```
packages/core     the skeleton: DecisionPolicy, World, Night Watch, coverage, shrink, Wards and Pareto frontier
packages/cli      rip CLI: runs a world against a rules file, writes reports/latest.md
apps/igor         world/ (identities in Vesper) and src/ (React screens)
apps/salt-circle  world/ (agent tasks)          and src/ (React screens)
rules/            rule packs, JSON
```

Core knows no word from either app. A world plugs in through one interface, and the screens and the CLI call the same core.

## Build your own world

A third app on the skeleton is one folder that implements `World<S>` from `packages/core/src/world/types.ts`. `S` is your stitch type: one part of a monster.

| Member | What you provide |
|---|---|
| `schema` | The signals your rules may read, each a number, a boolean or a list of values. Never the truth label. |
| `members` | Villagers and monsters from one seed. Use `makePrng(seed)` from core; never `Math.random()`. |
| `records(stitches)` | The signal records for any subset of a monster's stitches. Decide what each signal becomes when its stitch is missing; shrinking depends on it. |
| `harmDone(records)` | Whether the attack still does its harm. A monster walks only when every record is approved and this is true. |
| `stitchLabel(stitch)` | Plain words for the autopsy, such as "a child's ID number". |
| `signalsChanged(stitch)` | The signals a stitch sets. Core uses it to name the blind spot. |

Then call core:

```ts
import {
  evaluateDefenses, formatArenaTrace, makeArenaTrace,
  parseRules, rulePolicy, runArenaRound, shrinkPolicy,
} from "@rip/core";

const parsed = parseRules(rulesJson, world.schema);
if (!parsed.ok) throw new Error(parsed.errors.map((error) => error.message).join("\n"));
const policy = rulePolicy(parsed.ruleSet, "my-policy");
const baseline = runArenaRound(world, policy, seed);
const counterexample = shrinkPolicy(world, monster, policy);
const wards = evaluateDefenses(world, baseline, parsed.ruleSet, proposedWards);
const selected = wards.find((ward) => ward.defense.id === selectedWardId);
const trace = makeArenaTrace(baseline, selected?.round);
console.log(formatArenaTrace(trace, wards));
```

Stitch Lab (one record per applicant) and Ward Circle (one record per agent action, with a running total) show the two shapes a member can take. A promo-abuse or seller-onboarding world would follow the same pattern.

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run dev:igor          # Stitch Lab, with reload
npm run dev:salt-circle   # Ward Circle, with reload
npx vitest run            # every example and property test, once
npm run report            # every pack in rules/ plus the crypt, writes reports/latest.md, exits 1 if a crypt monster walks
npm run validate:strategy -- .kiro/proposals/mummy-ring.example.json
npm run mcp:rip           # local stdio MCP server with run_lab and explain_monster
```

To add a caught monster to the crypt, cast a Ward on the Stitch Lab Crypt screen, download its JSON entry, review it, commit it under `crypt/` and run `npm run report`.

The whole site as it is hosted, with the front door at `/` and the apps at `/igor/` and `/salt-circle/`:

```bash
npm run build:site
npm run preview:site      # http://localhost:4173
```

### Host it on Cloud Run

The `Dockerfile` builds the site and serves the files with Caddy. The container runs no application code: the apps run in the visitor's browser. With the gcloud CLI signed in, from the repo root:

```bash
gcloud run deploy rules-in-peril --source . --project <project-id> --region <region> --allow-unauthenticated --max-instances 2
```

The project needs billing switched on. gcloud asks to enable the APIs it needs the first time, and prints the site's address when it finishes. Run the same command again to publish a new version.

### Publish on every push to main

`.github/workflows/deploy.yml` builds the image and deploys it each time `main` changes. It signs in to Google Cloud with a short-lived identity token from GitHub, so no key is stored anywhere. It reads four settings from the repository's Actions secrets. They are identifiers, not credentials, and are kept there so they stay out of the files and the public logs:

- `GCP_PROJECT_ID` and `GCP_REGION`: where the service runs.
- `GCP_WORKLOAD_IDENTITY_PROVIDER`: the Google Cloud identity provider that trusts this repository.
- `GCP_DEPLOY_SA`: the service account the workflow deploys as.

If any of the four is missing, the workflow publishes nothing and still passes.

## How Kiro was used

The headings follow the write-up questions in the Kiroween rules. Each spec, hook and agent gets one line, added in the same change as the thing itself.

The steering files, the rule-engine requirements and design, and the two hooks were drafted outside Kiro and committed for Kiro to work from. The screens in `apps/`, the front door and the hosting files were also built outside Kiro. The engine (`packages/core`), the two worlds, the CLI and the screen adapters were written by Kiro: the rule engine from the rule-engine spec's task list, the rest from agent chat. Joining the two was done outside Kiro and changed no engine code, only the dependency versions.

### Kiro IDE, CLI, Web, Crew

- **Kiro IDE** · spec tasks wrote the rule engine. Agent chat wrote the rest of the engine, the worlds, the CLI and the adapters, and ran the tests and builds from the IDE terminal.

### Custom agents

- **Monster Doctor** · `.kiro/agents/monster-doctor.md` · reviewed synthetic strategy coverage, determinism, harm predicates and shrink semantics. It found harmless Salt monsters labelled as attacks, an empty Igor monster that remained harmful and rings without a ring signal; all three were corrected and tested.
- **Grave Warden** · `.kiro/agents/grave-warden.md` · reviewed separate villager prices, Pareto evidence and residual-walker labels. It found missing per-Ward report deltas and an overbroad `complete` label; both were corrected.
- **Crypt Auditor** · `.kiro/agents/crypt-auditor.md` · independently reviewed requirement evidence and caught heuristic Autopsy reasons, misleading crypt enforcement claims, weak shrink generation and stale documentation. Its validation commands were blocked by PowerShell execution policy, so only its source findings are credited; the parent session ran validation with `.cmd` shims.
- **Review record** · [docs/agent-review.md](docs/agent-review.md) records accepted corrections and deferred findings. Full outputs remain in the Kiro session export.
- **Offline Claude proposal handoff** · `.kiro/proposals/` · Claude or a human can return strict JSON, which RIP validates with Zod against the selected world's signals before any human-reviewed implementation. The deployed apps make no model call and read no key.
- **Built-in sub-agent** · Kiro delegated one multi-module job to its general task sub-agent in a fresh context: shrink, fix pricing, the Igor and Salt Circle worlds, the CLI and the two adapters.

### Agent hooks

- **Lab report on rules save** · `.kiro/hooks/lab-report-on-rules-save.json` · when Kiro saves a rule pack in `rules/`, runs the CLI and rewrites `reports/latest.md`. Switched on once the crypt and the CLI's exit code existed. Observed twice: an agent edit to `rules/starter-fintech.json` (`40` to `40.0`, same meaning) and its revert each rewrote `reports/latest.md` within a second, with the same content and the crypt at 1 caught, 0 rose. The hook's console output was not captured.
- **Property tests after each task** · `.kiro/hooks/property-tests-after-task.json` · intended to run property tests after a spec task. It was switched on while the rule-engine spec ran its 20 tasks, with no record of whether it fired there. It did not visibly fire for the adversarial-arena execution path, so every validation is credited to explicit Kiro terminal commands rather than the hook.

### Spec-driven development

- **rule-engine** (R3) · `.kiro/specs/rule-engine/` · requirements in EARS and a design with six correctness properties. Kiro wrote the task list and ran all 20 tasks: 14 that built `packages/core/src/rules` and 6 that fixed what a code review found. Its 31 example tests and 14 property tests pass. A second rule engine, written in chat to the same design while the spec ran, was replaced by this one. Nothing built on the chat version had to change.
- **adversarial-arena** (R2, R4, R5, R7) · `.kiro/specs/adversarial-arena/` · requirements, reviewed design and ten implementation tasks for DecisionPolicy, Night Watches, coverage, Wards, Pareto evidence and both Halloween arenas. Tasks 1–9 were implemented in order with tests after each task; the PostTaskExec hook did not visibly fire, so validation is credited to explicit Kiro terminal runs rather than the hook.
- **crypt-mcp-power** (R6, R9) · `.kiro/specs/crypt-mcp-power/` · requirements, design and ten tasks for the crypt entry format, crypt replay with CLI exit codes, browser crypt downloads, the MCP server and the Power. Tasks 1–5 and 7 are done with tests; the manual Kiro steps in tasks 6, 8, 9 and 10 are recorded as open in its `tasks.md`.

The prompt that starts each spec in Kiro is kept in [docs/kiro-prompts.md](docs/kiro-prompts.md), with the order the specs run in.

What the spec changed: the six properties existed before any code, so the tests asked for "first match wins for any rule set" instead of a few hand-picked cases. The later worlds had no spec, and their first version passed its own tests while every monster walked (see property-based testing).

### Steering docs

- **Five always-on files** · `.kiro/steering/` · product, tech, structure, synthetic-only and glossary hold every Kiro chat to the plan, to synthetic data and to one set of words.
- What they changed in practice: generated worlds use Vesper and the `VSP-` ID form, never a real ID format (synthetic-only). Core has no clock, no `Math.random()` and no app words (tech, structure). The Igor demo was checked against the acceptance line in `product.md`, which is how the first world's failure was spotted.

### MCP

- **rip-policy-arena** · `packages/cli/src/mcp-server.ts` · a local stdio server (`npm run mcp:rip`) with two tools: `run_lab` runs a world against a rule pack and seed, and `explain_monster` returns the Autopsy of one walker. Inputs are checked with Zod and rules paths must stay inside `rules/`. Tests call both tools through an in-memory MCP client. It is a dev tool only: it is not in the site bundle or the Cloud Run image. Kiro starts it from the Power below (or from `.kiro/settings/mcp.json`; keep only one on). Called from Kiro chat: `run_lab` for stitch-lab, `rules/starter-fintech.json`, seed 1818 returned 75 caught, 45 walked, 5 villagers rejected and 47 reviewed, matching `reports/latest.md`; `explain_monster` for m17 returned 9 stitches shrunk to 2 (a child's ID number, a made-up name) with blind spot `registry`. Launching it for real found a bug the in-memory tests missed: the server exited at startup because its "am I the entry file" check failed under `vite-node`. Fix: a separate `mcp-main.ts` entry file.

### Property-based testing

- **Rule-engine properties, test design** · fast-check generated signal names from regular expressions, which was slow enough that 15 property tests timed out. Fix: generators draw from fixed name pools. The suite went from over six minutes to about one second, with the same properties.
- **Inherited names, caught by review, not by a property** · a rule could read `constructor` or `toString` as a signal and still get a verdict, because lookups followed the prototype chain. No property saw it: generated signal names never spell those words. Fix: own-property lookups, and the unknown-signal property now draws those names.
- **Igor world, caught by acceptance, not by a property** · the first world's tests passed, but the CLI report showed 120 of 120 monsters walking, and shrinking could cut a monster down to nothing because a missing stitch fell back to a clean value. Fix: defined values for missing stitches, causal harm, and careless monsters. A test checks the demo line in `product.md`: monster #17 shrinks to two stitches, each cut gets it caught, and the blind spot is `registry`.
- **Defense replay property** · the first replay assertion compared `DecisionPolicy` function references and fast-check shrank the failure to seed 1 with an empty RuleSet. Fix: compare all serializable defense evidence byte-for-byte, while separately snapshotting world schema, members, baseline rules, round and defense input.
- **Custom-agent findings turned into properties** · Monster Doctor found harmless Salt monsters labelled `split-refund`, empty Igor harm and rings without ring signals. The generators were corrected and requirement-specific tests were added. See [docs/agent-review.md](docs/agent-review.md).

### Kiro powers

- **rip-policy-arena** · `.kiro/powers/rip-policy-arena/` · packages the MCP server with steering for synthetic data, first-match rules, label blindness and "smallest found" wording, plus a `run-rip-policy-arena` skill. Imported into Kiro IDE from the folder; the `run_lab` and `explain_monster` calls above ran through the Power's bundled server.

## License

MIT. See [LICENSE](LICENSE).
