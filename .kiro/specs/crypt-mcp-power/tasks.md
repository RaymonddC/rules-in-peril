# Implementation Plan: Crypt, Kiro MCP and Power

Run tasks in order. Stop after each task for review. A task is complete only when its listed tests and typechecks pass. Never weaken a property, hide a rising crypt monster or add a secret to make validation pass.

- [x] 1. Add the generic crypt boundary and path confinement
  - Create `packages/core/src/crypt/crypt-entry.ts` with strict version-1 Zod schema, stable ids, supported world ids, unsigned seed, non-empty stitches and caughtBy evidence.
  - Validate normalized workspace-relative `rules/*.json` paths and reject absolute paths, backslashes, traversal, URLs, timestamps and UUID-style ids.
  - Export crypt schema, parser and types from `@rip/core`.
  - Add example tests for strict shape, reserved metadata, path cases and caughtBy outcomes.
  - Add property tests for arbitrary JSON total validation and generated path confinement.
  - _Requirements: 1.1–1.10; Properties 7–8_

- [x] 2. Add world codecs, world registry and committed rule packs
  - Create CLI-local Zod codecs for every Stitch Lab and Ward Circle stitch discriminant and field.
  - Create `world-registry.ts` with canonical member counts, world factories, signal schemas and codecs.
  - Add stable rule-pack-to-world mapping and reject unmapped discovered packs.
  - Add `rules/starter-fintech-ward-b.json` with the measured review Ward prepended.
  - Add `rules/ward-circle-guardrails.json` as the source of truth for Ward Circle's baseline.
  - Update Ward Circle world/app to consume the JSON source without changing its measured behavior.
  - Add codec and mapping tests, including unknown keys, enums, non-finite amounts and every committed rule pack.
  - _Requirements: 1.7, 3.2, 4.1–4.6_

- [x] 3. Refactor shared deterministic lab and Autopsy orchestration
  - Create `packages/cli/src/paths.ts` with lexical and resolved-directory confinement.
  - Create `packages/cli/src/lab.ts` with pure `runLab` and `explainMonster` result APIs; keep all file reads in CLI.
  - Make `run.ts` a thin process wrapper over shared orchestration.
  - Ensure `explainMonster` reruns from world, rules, seed and monster id; no hidden process state.
  - Return actual one-more-cut policy reasons or `harm-stops` from replay evidence.
  - Add exact example tests for both worlds, missing/non-walking ids and seed-1818 acceptance.
  - Add properties for deterministic lab replay and explain/shrink equivalence.
  - _Requirements: 6.3–6.8, 7.1–7.8; Properties 4–6_

- [x] 4. Implement crypt discovery, replay, report and exit codes
  - Create `packages/cli/src/crypt.ts` and `report.ts`.
  - Discover `rules/*.json` and `crypt/*.json` in stable normalized order.
  - Parse every candidate before evaluating or writing a report; collect all validation errors and return no partial success evidence.
  - Replay every crypt monster with the referenced world, seed, stitches and rule pack.
  - Classify each entry exactly once as caught or rose; reject/review count as caught.
  - Produce deterministic Markdown with every rule-pack Night Watch and crypt result.
  - Write `reports/latest.md` once after successful validation.
  - Return exit 0 when all entries are caught and exit 1 when any rises or validation fails.
  - Add `crypt/stitch-lab-m17-registry-review.json` caught by the defended pack.
  - Add example tests for caught, rose, invalid among valid, duplicate ids and stable ordering.
  - Add crypt determinism, conservation and rise-semantics properties.
  - Add a controlled test proving exit 1 without committing a walking crypt entry.
  - _Requirements: 3.1–3.9, 4.1–4.6; Properties 1–3_

- [x] 5. Replace the browser Crypt preview with valid downloads and measured enforcement language
  - Build a version-1 Crypt_Entry from each shrunk baseline walker caught by the selected castable Ward.
  - Include actual policy id/version, caught outcome and fired reason from the defended round.
  - Download one JSON file per monster with deterministic file names.
  - For custom policies, also download the defended rule pack and explain its required `rules/` path.
  - Replace preview-only terminal text with current CLI behavior only after Task 4 passes.
  - Explain review, commit and enforcement boundaries plainly.
  - Add adapter tests that parse downloaded entries with generic and Stitch Lab codecs and compare policy evidence.
  - Preserve keyboard operation and reduced-motion behavior.
  - _Requirements: 2.1–2.6, 3.5–3.7_

- [x] 6. Enable and actually test the rule-save hook
  - Confirm all Task 1–5 tests, typechecks, build and report pass before enabling.
  - Change only the existing hook's enabled state; keep `npm run --silent report` and the rules matcher.
  - Make one semantics-preserving Kiro edit to a rule JSON and observe whether PostFileSave fires.
  - If it fires, record exact exit/result. If it does not, record `enabled but not observed`; do not fabricate evidence.
  - Never bypass a hook failure by disabling it, weakening a property or pinning a seed.
  - _Requirements: 5.1–5.6_

- [x] 7. Add strict MCP schemas, handlers and stdio server
  - Add approved direct dependencies to `@rip/cli`: `@modelcontextprotocol/sdk` and `zod`; record resolved versions in lockfile.
  - Create strict `run_lab` and `explain_monster` input schemas with supported worlds, uint32 seed, confined rules path and stable monster id.
  - Create pure handlers that call `lab.ts` and return deterministic text plus structured content.
  - Create `mcp-server.ts` using stdio only and register exactly two tools.
  - Keep protocol on stdout and diagnostics on stderr; expose no HTTP listener or network call.
  - Add root `mcp:rip` script.
  - Add handler tests for parity, deterministic replay, extra fields, traversal, invalid rules and missing/non-walking monsters.
  - Add MCP total-validation property tests.
  - Verify MCP code is absent from Vite bundles through import boundaries and successful static build.
  - _Requirements: 6.1–6.8, 7.1–7.8, 8.1–8.8, 10.1–10.6; Properties 4–8_

- [x] 8. Configure Kiro MCP and make real tool calls
  - Create `.kiro/settings/mcp.json` with portable npm command, no cwd, env, key or auto-approval.
  - Connect `rip-policy-arena` in Kiro and verify exactly `run_lab` and `explain_monster` appear.
  - Call `run_lab` for Stitch Lab, `rules/starter-fintech.json`, seed 1818.
  - Call `explain_monster` for one returned walker with the exact same inputs.
  - Compare tool totals and Autopsy to direct orchestration tests.
  - Retain judge-safe screenshots/transcript without machine paths; keep raw MCP logs private.
  - If Kiro cannot connect, report the actual error and do not claim MCP use.
  - _Requirements: 6.1–6.8, 7.1–7.8, 8.6–8.8_

- [x] 9. Package, import and invoke the RIP Kiro Power
  - Create valid `.kiro/powers/rip-policy-arena/plugin.json` and bundled stdio `mcp.json`.
  - Add `/run-rip-policy-arena` skill with matching folder/frontmatter names.
  - Add Power instructions and steering for synthetic-only data, stable inputs, first-match policy, label blindness, separate prices and smallest-found wording.
  - Temporarily disable workspace MCP while testing the bundled Power server to avoid duplicate tools.
  - Import the Power through Kiro IDE, confirm activation and invoke the skill on a real Night Watch.
  - Re-enable only one intended MCP source afterward.
  - Record only actual activation/tool evidence in README and session export.
  - _Requirements: 9.1–9.8, 10.1–10.6_

- [ ] 10. Verify deployment, accessibility evidence and final submission claims
  - Run `npx vitest run` once.
  - Run every workspace typecheck.
  - Run `npm run build:site`.
  - Run `npm run report` and confirm committed crypt exit 0.
  - Run the strategy proposal validator.
  - Read the latest GitHub Actions deployment conclusion and public URL without altering cloud configuration.
  - Request front door, Stitch Lab and Ward Circle public URLs without login and record status.
  - Review source evidence for labels, focus, text status and reduced-motion branches.
  - Leave keyboard order, contrast, 200% zoom, mobile width and video duration unchecked until a person completes `docs/demo-checklist.md`.
  - Update README, technical depth and Kiro write-up with only actual MCP, Power, hook, deployment and crypt results.
  - State clearly that Claude proposes/explains while deterministic TypeScript calculates.
  - Export and review the Kiro session before sharing excerpts.
  - Remove temporary logs, run `git diff --check`, commit and push only reviewed files.
  - _Requirements: 10.1–10.6, 11.1–11.6 and all completion evidence_

## Status notes

- Task 2: Ward Circle still builds its baseline from `GUARDRAIL_PACK` in `apps/salt-circle/world/index.ts`. `world-codecs.test.ts` fails if `rules/ward-circle-guardrails.json` drifts from it. The app does not read the JSON file directly.
- Task 6: observed. An agent edit to `rules/starter-fintech.json` (`40` to `40.0`) and its revert each rewrote `reports/latest.md` within a second; crypt stayed 1 caught, 0 rose. The hook's console output was not captured.
- Task 8: the user created `.kiro/settings/mcp.json`. A real stdio launch showed the server exited at startup under `vite-node`; fixed with `mcp-main.ts`.
- Task 9: the user imported the Power. From Kiro chat, `run_lab` (stitch-lab, `rules/starter-fintech.json`, 1818) returned 75 caught / 45 walked / 5 rejected / 47 review, and `explain_monster` m17 returned 9 → 2 stitches with blind spot `registry`. Both match the direct orchestration tests.
- Task 10: tests (34 files, 183 tests), all workspace typechecks, `npm run build:site`, `npm run report` (exit 0, crypt 1 caught, 0 rose) and the strategy validator pass. The last deploy run for `701e1f8` succeeded in GitHub Actions. Public URL requests, the manual accessibility checks, the video and the session export are still open.
