# RIP workspace agents

These custom agents are repository-specific and are discovered from `.kiro/agents/`. They are reviewers, not implementation agents. None should be described as having reviewed the repository until it has actually been invoked and its output retained.

## Kiro IDE

Open this repository as the workspace. In Kiro Chat, use the agent selector to choose the agent, then send a scoped review request.

### Monster Doctor

Choose `monster-doctor`, then send:

```text
Review the implemented Igor and Salt Circle attack strategies against the adversarial-arena requirements. Focus on strategy coverage, determinism, harm predicates, schema fit, and missing tests. Do not change files.
```

### Grave Warden

Choose `grave-warden`, then send:

```text
Review the candidate Wards and their measured evidence. Check gap closure, separate villager reject and review prices, Pareto calculations, incomplete-defense labels, and missing tests. Do not change files.
```

### Crypt Auditor

Choose `crypt-auditor`, then send:

```text
Audit the adversarial arena by requirement. Run the approved one-shot validation commands where needed, report PASS or FAIL with evidence, and do not fix findings.
```

## Kiro CLI

Run each command from the repository root to start a dedicated chat with that workspace agent:

```powershell
kiro-cli chat --agent monster-doctor
kiro-cli chat --agent grave-warden
kiro-cli chat --agent crypt-auditor
```

Then paste the corresponding review request above. In an existing Kiro CLI chat, use `/agent swap` and select the workspace agent instead of starting another process.

The definitions grant only tag-based tool access. `monster-doctor` and `grave-warden` have `read` only. `crypt-auditor` has `read` and `shell`, with its prompt restricting shell use to the listed one-shot validations and read-only local Git commands. None includes MCP tools, Powers, write tools, or network tools.

## Offline Claude proposal handoff

To ask a Claude-backed Kiro session for a strategy without adding a runtime model or key, use the copy-ready prompt in `.kiro/proposals/README.md`. Save JSON only, then validate it:

```powershell
npm run validate:strategy -- .kiro/proposals/your-proposal.json
```

After validation, invoke Monster Doctor and Grave Warden on the proposal. Validation checks shape and world signals; it does not approve or implement the strategy.
