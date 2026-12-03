# Design Document: Crypt, Kiro MCP and Power

## Overview

This design completes two product requirements with one deterministic orchestration layer:

- **R6:** retained counterexamples are validated, replayed and enforced by CLI exit code.
- **R9:** Kiro calls the same arena and Autopsy through local MCP tools.

The main design rule is that CLI, MCP and crypt replay do not reimplement policy logic. They call `packages/cli/src/lab.ts`, which delegates all decisions, reports, shrinking and coverage to `@rip/core` and the two existing worlds.

Claude remains outside the calculation boundary:

```text
Kiro model (optional Claude)
  chooses tool and paraphrases evidence
                │
                ▼
local stdio MCP server ── strict Zod input
                │
                ▼
packages/cli/src/lab.ts ── deterministic orchestration
                │
        ┌───────┴────────┐
        ▼                ▼
   @rip/core       app world modules
        │
        ▼
verdicts, shrink, coverage, prices, reports
```

The deployed Vite applications import neither the MCP SDK nor the server. Cloud Run continues to serve static files through Caddy.

## Architecture

```text
rules/*.json ───────────────────────────────┐
crypt/*.json ── Zod ── world stitch codec ─┤
                                            ▼
                                  CLI orchestration (lab.ts)
                                    │       │       │
                              run one lab   │   explain walker
                                    │       │       │
                                    └── crypt replay┘
                                            │
                         ┌──────────────────┼──────────────────┐
                         ▼                  ▼                  ▼
                  command line        MCP run_lab      MCP explain_monster
                         │                  │                  │
                         └──────── deterministic evidence ─────┘

Kiro Power
  ├─ skill: /run-rip-policy-arena
  ├─ steering: synthetic-only + evidence language
  └─ bundled stdio MCP server
```

## Files

```text
packages/core/src/crypt/
  crypt-entry.ts                 generic versioned Zod boundary
  crypt-entry.test.ts
  crypt-entry.prop.test.ts

packages/cli/src/
  paths.ts                       workspace-relative confinement
  world-registry.ts              supported worlds and rule-pack mapping
  world-codecs.ts                world-specific stitch Zod schemas
  lab.ts                         shared deterministic orchestration
  lab.test.ts
  crypt.ts                       discovery, validation and replay
  crypt.test.ts
  report.ts                      all packs + crypt deterministic Markdown
  run.ts                         thin process wrapper and exit code
  mcp-schemas.ts                 strict tool input schemas
  mcp-tools.ts                   pure handlers returning structured evidence
  mcp-tools.test.ts
  mcp-server.ts                  stdio transport only

rules/
  starter-fintech.json
  starter-fintech-ward-b.json
  ward-circle-guardrails.json

crypt/
  stitch-lab-m17-registry-review.json

.kiro/settings/mcp.json
.kiro/powers/rip-policy-arena/
  plugin.json
  mcp.json
  dev.kiro/INSTRUCTIONS.md
  dev.kiro/steering/policy-arena.md
  skills/run-rip-policy-arena/SKILL.md
```

The existing `.gitkeep` files are removed once each directory has a real file.

## Components and Interfaces

### 1. Generic crypt entry

`packages/core/src/crypt/crypt-entry.ts` contains the boundary shared by browser and CLI:

```ts
export interface CryptEntryV1<S = unknown> {
  readonly version: 1;
  readonly id: string;
  readonly worldId: "stitch-lab" | "ward-circle";
  readonly seed: number;
  readonly strategyId: string;
  readonly rulesPath: string;
  readonly monsterId: string;
  readonly stitches: readonly S[];
  readonly caughtBy: {
    readonly policyId: string;
    readonly policyVersion: string;
    readonly outcome: "reject" | "review";
    readonly reasonId: string;
  };
}
```

`CryptEntrySchema` is strict. The generic schema validates metadata and a non-empty unknown stitch list. CLI then validates each stitch against the selected world's codec.

Stable ids use lowercase dashes and describe content, for example:

```text
stitch-lab-m17-registry-review
```

No date or UUID is required. `rulesPath` uses `/` separators and must match:

```text
rules/<file>.json
```

It rejects:

- drive-letter paths,
- paths starting `/` or `\\`,
- `..` segments,
- backslashes,
- URLs,
- non-JSON suffixes,
- files outside `rules/`.

Truth-label fields are impossible because strict schema rejects unknown keys.

### 2. World-specific stitch codecs

`packages/cli/src/world-codecs.ts` owns Zod schemas because files cross the Node boundary there and core must remain world-neutral.

```ts
interface WorldStitchCodec<S> {
  readonly worldId: WorldId;
  readonly schema: z.ZodType<S>;
  parse(stitches: readonly unknown[]):
    | { ok: true; stitches: readonly S[] }
    | { ok: false; errors: readonly string[] };
}
```

The codecs mirror the current discriminated unions exactly:

- Stitch Lab: `idNumber`, `name`, `phone`, `email`, `device`, `address`, `network`, `file`, `speed`.
- Ward Circle: `actionType` plus finite `amount`.

Unknown stitch keys and values fail the whole crypt replay.

### 3. Workspace path confinement

`packages/cli/src/paths.ts` separates lexical validation from filesystem resolution:

```ts
export function validateRulesPath(value: string): PathResult;
export function resolveInside(
  workspaceRoot: string,
  relativePath: string,
  allowedDirectory: "rules" | "crypt",
): PathResult;
```

Resolution uses `path.resolve`, then verifies the resolved path remains below the expected root by comparing normalized path segments. It never trusts prefix string matching alone.

MCP returns only the original normalized workspace-relative path. Absolute resolved paths never enter tool output, reports or errors shown to users.

### 4. World registry

`packages/cli/src/world-registry.ts` is the only Node-side registry of supported worlds and committed rule packs:

```ts
export type WorldId = "stitch-lab" | "ward-circle";

interface RegisteredWorld<S> {
  readonly id: WorldId;
  readonly signalSchema: SignalSchema;
  readonly memberCounts: { villagers: number; monsters: number };
  make(seed: number): World<S>;
  readonly stitchCodec: WorldStitchCodec<S>;
}
```

Canonical counts remain:

```text
Stitch Lab   880 villagers, 120 monsters
Ward Circle  440 villagers, 60 monsters
```

Rule-pack mapping is committed code, not inferred from an absolute path:

```ts
const RULE_PACK_WORLDS = {
  "rules/starter-fintech.json": "stitch-lab",
  "rules/starter-fintech-ward-b.json": "stitch-lab",
  "rules/ward-circle-guardrails.json": "ward-circle",
} as const;
```

Every discovered `rules/*.json` must appear in the mapping. Unknown packs stop the report.

The defended Stitch Lab pack prepends the measured Ward B rule to the starter policy. The Ward Circle JSON becomes the source of truth for its current baseline guardrail.

### 5. Shared lab orchestration

`packages/cli/src/lab.ts` contains no process or protocol behavior:

```ts
export interface RunLabInput {
  readonly worldId: WorldId;
  readonly rulesPath: string;
  readonly seed: number;
}

export interface RunLabEvidence<S = unknown> {
  readonly input: RunLabInput;
  readonly policyId: string;
  readonly policyVersion: string;
  readonly round: ArenaRound<S>;
  readonly walkerIds: readonly string[];
  readonly markdown: string;
}

export function runLab(
  workspaceRoot: string,
  input: RunLabInput,
): RunLabResult;
```

Steps:

1. Validate world id, path and seed.
2. Read and JSON-parse rules.
3. Call `parseRules` against the registered world schema.
4. Build the world from the seed and canonical counts.
5. Create RulePolicy and one ArenaRound.
6. Return structured totals, walker ids, coverage and deterministic Markdown.

Expected errors are data:

```ts
type RunLabResult =
  | { ok: true; evidence: RunLabEvidence }
  | { ok: false; errors: readonly string[] };
```

No partial evidence accompanies errors.

### 6. Autopsy orchestration

```ts
export interface ExplainMonsterInput extends RunLabInput {
  readonly monsterId: string;
}

export interface MonsterExplanation {
  readonly worldId: WorldId;
  readonly rulesPath: string;
  readonly seed: number;
  readonly monsterId: string;
  readonly strategyId: string;
  readonly stitchesBefore: number;
  readonly stitchesAfter: number;
  readonly remainingStitches: readonly string[];
  readonly blindSpotSignals: readonly string[];
  readonly oneMoreCut: readonly {
    readonly removedStitch: string;
    readonly result: "caught" | "harm-stops";
    readonly reasonId: string | null;
  }[];
  readonly summary: string;
}
```

`explainMonster` first calls the same lab orchestration. It rejects an absent or non-walking monster. It runs `shrinkPolicy` with the same RulePolicy, then removes each remaining stitch once more and re-evaluates records to distinguish policy catch from harm disappearance.

The fixed summary form is deterministic:

```text
Monster m17: the smallest found by the search has 2 stitches. Blind spot: registry.
```

Kiro may paraphrase after receiving this, but the tool result remains unchanged.

### 7. Browser crypt creation

Stitch Lab's adapter already holds:

- the original Monster and stitches,
- the selected Ward's defended ArenaRound,
- policy id and version,
- reason traces.

For each baseline walker caught by a castable Ward, the adapter builds a `CryptEntryV1<IgorStitch>` using the shrunk stitches and the first non-approve reason from the defended replay.

The browser view gains:

```ts
interface CryptFileView {
  readonly fileName: string;
  readonly entry: CryptEntryV1<unknown>;
}
```

The Crypt screen downloads each entry separately. It also downloads the defended rule pack if it is not already a committed pack. The built-in Ward B points to the committed:

```text
rules/starter-fintech-ward-b.json
```

The screen says:

> Download, review, then commit this file under crypt/. Enforcement begins only after the committed entry passes `npm run report`.

Ward Circle may expose the same download after its UI gains a crypt screen; that screen is not required for the first R6 acceptance because CLI supports both worlds.

### 8. Crypt replay

`packages/cli/src/crypt.ts`:

```ts
export interface CryptReplayResult {
  readonly entries: readonly {
    readonly id: string;
    readonly worldId: WorldId;
    readonly strategyId: string;
    readonly rulesPath: string;
    readonly outcome: "reject" | "review" | "approve";
    readonly reasonId: string | null;
    readonly status: "caught" | "rose";
  }[];
  readonly caught: number;
  readonly rose: number;
}
```

For every entry:

1. Validate generic metadata.
2. Validate stitches through the registered world codec.
3. Load and validate the referenced rules.
4. Rebuild the monster records with `world.records(stitches)`.
5. Evaluate every record in sequence through RulePolicy.
6. `rose` iff all outcomes are approve and `harmDone` is true.
7. Otherwise `caught`; report the first non-approve outcome/reason, or `harm-stops` when policy approves but harm is false.

Discovery sorts normalized workspace-relative file paths. Duplicate entry ids fail the entire replay before evaluating status.

### 9. Report command and process exit

`packages/cli/src/report.ts` performs all validation before writing:

1. Discover and map every `rules/*.json`.
2. Run every rule pack.
3. Discover and parse every `crypt/*.json`.
4. Replay crypt.
5. Build one Markdown string.
6. Write `reports/latest.md` once.

If rule or crypt validation fails, it writes no new report. The command prints errors and exits 1.

If validation succeeds, it always writes the complete report. Exit code is:

```text
0  all crypt entries caught
1  one or more crypt entries rose
```

A pure `buildReportEvidence` function returns `{ markdown, exitCode }` so tests do not need to terminate the Vitest process.

### 10. MCP schemas and tools

Dependency placement:

```json
packages/cli/package.json
{
  "dependencies": {
    "@rip/core": "*",
    "@modelcontextprotocol/sdk": "<resolved version>",
    "zod": "^4.6.6"
  }
}
```

The lockfile records the actual SDK version. Zod is direct because CLI imports it.

Strict schemas:

```ts
const RunLabInputSchema = z.object({
  worldId: z.enum(["stitch-lab", "ward-circle"]),
  rulesPath: RulesPathSchema,
  seed: z.number().int().min(0).max(0xffffffff),
}).strict();

const ExplainMonsterInputSchema = RunLabInputSchema.extend({
  monsterId: StableIdSchema,
}).strict();
```

`mcp-tools.ts` exports pure handlers independently testable from transport:

```ts
handleRunLab(input: unknown): Promise<McpToolResult>;
handleExplainMonster(input: unknown): Promise<McpToolResult>;
```

Success returns both structured JSON and concise text. Errors use MCP tool-error results and never throw raw filesystem paths.

`mcp-server.ts` uses the SDK's stdio server and registers exactly two tools. It emits protocol output only on stdout and diagnostics only on stderr.

Root script:

```json
"mcp:rip": "vite-node packages/cli/src/mcp-server.ts"
```

### 11. Workspace MCP configuration

`.kiro/settings/mcp.json`:

```json
{
  "mcpServers": {
    "rip-policy-arena": {
      "command": "npm",
      "args": ["run", "--silent", "mcp:rip"],
      "disabled": false,
      "autoApprove": [],
      "disabledTools": []
    }
  }
}
```

No absolute `cwd`, environment secret or API key is committed. Initial calls require approval.

The server is verified in Kiro's MCP panel and with one actual call to each tool. The workspace server is disabled temporarily when testing the Power-bundled copy.

### 12. RIP Power

Files:

```text
.kiro/powers/rip-policy-arena/plugin.json
.kiro/powers/rip-policy-arena/mcp.json
.kiro/powers/rip-policy-arena/dev.kiro/INSTRUCTIONS.md
.kiro/powers/rip-policy-arena/dev.kiro/steering/policy-arena.md
.kiro/powers/rip-policy-arena/skills/run-rip-policy-arena/SKILL.md
```

`plugin.json` follows the agent-plugins schema and names the Power `rip-policy-arena`.

The skill:

1. asks for missing world, rules path and seed;
2. calls `run_lab` once;
3. reports measured totals and walker ids;
4. calls `explain_monster` only when requested;
5. reuses exact inputs;
6. says `the smallest found by the search`;
7. refuses real-system evasion translation.

Power steering repeats the project invariants but does not replace workspace steering.

Import and activation are manual Kiro IDE steps. The README says `created` until evidence proves imported and used; then it records the actual call.

### 13. Rule-save hook

The existing hook remains unchanged until crypt and report acceptance pass. Then only `enabled` changes to true.

To demonstrate use:

1. Kiro makes a semantics-preserving edit to a rule JSON, such as whitespace normalization.
2. Observe the PostFileSave hook command.
3. Verify report and crypt result.
4. Revert no committed semantic content; formatting may remain.
5. Record exact PASS or failure in README.

If the environment does not emit the hook event, README says `enabled but not observed`.

### 14. Deployment and accessibility checks

Deployment is read-only verification:

- use GitHub Actions or `gh run view` to read latest deploy conclusion;
- read the workflow's reported Cloud Run URL or repository deployment environment;
- request `/`, `/igor/` and `/salt-circle/` without credentials;
- do not alter cloud ids, IAM or secrets.

Automated accessibility evidence remains limited to:

- semantic labels in source,
- focus styles,
- no color-only status,
- reduced-motion branches,
- production build.

Human checks remain in `docs/demo-checklist.md` and are never marked automatically.

## Data Models

### Rule-pack run evidence

```ts
interface RulePackRunEvidence {
  readonly rulesPath: string;
  readonly worldId: WorldId;
  readonly seed: number;
  readonly policyId: string;
  readonly policyVersion: string;
  readonly totals: RunReport<unknown>["totals"];
  readonly walkerIds: readonly string[];
  readonly coverage: ArenaCoverage;
  readonly markdown: string;
}
```

### Complete report evidence

```ts
interface CompleteReportEvidence {
  readonly rulePacks: readonly RulePackRunEvidence[];
  readonly crypt: CryptReplayResult;
  readonly markdown: string;
  readonly exitCode: 0 | 1;
}
```

### MCP result envelope

```ts
interface ToolEvidenceResult<T> {
  readonly content: readonly [
    { readonly type: "text"; readonly text: string }
  ];
  readonly structuredContent: T;
  readonly isError?: boolean;
}
```

## Correctness Properties

### Property 1: Crypt replay determinism

*For any* valid crypt entries, worlds and referenced valid RulePolicies, replaying twice returns deeply equal structured results and byte-equal Markdown.

**Validates:** 3.5–3.9

### Property 2: Crypt conservation

*For any* valid crypt replay, every entry appears exactly once and `caught + rose = entries.length`.

**Validates:** 3.3–3.7

### Property 3: Rise semantics

*For any* valid entry, it rises exactly when every record verdict is approve and `harmDone(records)` is true.

**Validates:** 3.2–3.4

### Property 4: MCP replay

*For any* valid MCP tool input and fixed repository fixture set, two handler calls return deeply equal structured content and equal text.

**Validates:** 6.7–6.8, 7.8

### Property 5: MCP/CLI equivalence

*For any* valid lab input, `handleRunLab` totals, policy version, walker ids and Markdown equal direct `runLab` evidence.

**Validates:** 6.5–6.8

### Property 6: Explain/shrink equivalence

*For any* requested walker, `handleExplainMonster` stitches and blind spots equal direct `shrinkPolicy` on the same world, rules and seed.

**Validates:** 7.2–7.8

### Property 7: Path confinement

*For any* generated string containing absolute roots, separators, traversal or non-JSON suffixes, path validation never resolves outside the allowed directory. Every accepted path resolves inside it.

**Validates:** 1.5, 6.4, 8.2

### Property 8: Total boundary validation

*For any* JSON value, crypt and MCP input parsers return success or at least one error without throwing.

**Validates:** 1.1–1.10, 6.2–6.5, 7.1–7.3

## Error Handling

- Read all candidate files and collect schema errors before replaying or writing a report.
- Never include an absolute path in user-facing errors; identify files by normalized workspace-relative path.
- JSON parse failures, unknown worlds, unmapped rule packs, duplicate ids, invalid stitches and missing referenced rules are fatal validation errors.
- A missing/non-walking monster is an MCP tool error, not a server crash.
- Expected errors return nonzero CLI status or MCP `isError`; protocol remains alive.
- Unexpected MCP exceptions are logged to stderr with a generic tool error returned to Kiro. Raw stack paths are not returned.

## Testing Strategy

### Core example and property tests

- Valid Stitch Lab and Ward Circle crypt metadata.
- Strict unknown-key rejection.
- Reserved metadata rejection.
- Path edge cases and arbitrary-string path property.
- Total arbitrary-JSON validation.

### CLI tests

- Stitch codecs accept current serialized stitches and reject wrong discriminants, extra keys, enum values and non-finite numbers.
- All three rule packs map to the correct world.
- Same lab input returns same evidence.
- Seed-1818 baseline and defended acceptance.
- Crypt entry caught under Ward B.
- Controlled altered-policy fixture makes the same entry rise and returns exit 1.
- Invalid crypt among valid entries yields no partial result.
- Report file order is stable.

### MCP tests

- Strict schemas reject extra fields and path traversal.
- Each handler equals direct orchestration.
- Missing and non-walking monster errors.
- Two identical calls return equal structured/text content.
- Registered tool list is exactly `run_lab`, `explain_monster`.

### App tests

- Downloaded crypt entry parses with the generic schema and Igor stitch codec.
- Entry contains the actual selected Ward policy version and catch reason.
- UI explains review/commit/enforcement boundary.

### Required commands

```text
npx vitest run
npm run typecheck --workspaces --if-present
npm run build:site
npm run report
npm run validate:strategy -- .kiro/proposals/mummy-ring.example.json
```

### Manual Kiro evidence

- MCP panel connected, exactly two tools.
- Actual `run_lab` call.
- Actual `explain_monster` call with same inputs.
- Power imported and activated.
- `/run-rip-policy-arena` invoked.
- Rule-save hook result observed or honestly marked unobserved.
- Session exported and reviewed before sharing.

## Migration Plan

1. Add generic crypt schema and path confinement tests; no runtime callers change.
2. Add world codecs and registry; create JSON rule packs; existing app source remains until parity tests pass.
3. Refactor CLI orchestration behind `lab.ts`; keep current `npm run report` output compatible.
4. Add crypt replay and committed caught entry; test exit 0 and controlled exit 1.
5. Update browser crypt download and remove preview-only claims that are now implemented.
6. Enable and observe the rule-save hook.
7. Add MCP SDK/Zod dependencies, schemas, handlers and stdio server.
8. Configure and invoke workspace MCP tools.
9. Add, import and invoke the RIP Power.
10. Verify deployment, update evidence, run final commands and keep human accessibility checks open until completed.

Each step is independently testable and leaves the repository runnable.

## Security, Privacy and Design Constraints

- No Claude/Anthropic key is accepted, read or stored.
- Claude is used through Kiro authentication only when the user selects it.
- No MCP code is bundled into the browser.
- Every runtime calculation remains deterministic TypeScript.
- All scenarios remain synthetic and vendor-neutral.
- The MCP server has no network transport or HTTP listener.
- Original local SVG art, controlled soot/parchment/ember/violet/verdigris palette and system font stacks remain; no remote font or generated stock artwork is introduced.
- New transitions must follow the existing motion hierarchy and reduced-motion behavior. No animation delays policy evidence or changes a calculation.
