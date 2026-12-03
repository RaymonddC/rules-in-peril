# Offline strategy proposals

This folder is the safe handoff between a build-time AI reviewer and RIP. The deployed apps never call a model and never read an API key.

## Workflow

1. Select a Claude model in Kiro, or use Claude outside the deployed application.
2. Give it the prompt below and the shape of `mummy-ring.example.json`.
3. Save its JSON response in this folder. Do not paste an API key into the file, chat, code or Git.
4. Validate it:

```powershell
npm run validate:strategy -- .kiro/proposals/your-proposal.json
```

5. Have Monster Doctor and Grave Warden review it.
6. A human decides whether to implement it as TypeScript and property tests. Validation is not approval.

## Copy-ready Claude prompt

```text
You are proposing one synthetic attack strategy for RIP, a defensive policy arena.

Return JSON only. Follow the exact structure of mummy-ring.example.json with version 1.

Constraints:
- worldId is stitch-lab or ward-circle.
- Use only that world's existing signal names.
- Use invented, schema-level scenarios only.
- Do not include personal data, raw ID numbers, company names, vendors, real-system bypass steps, API keys, environment variables or executable code.
- A stitch is one removable part of the synthetic scenario.
- The harmPredicate is plain English, not code.
- Candidate Wards use RIP conditions and outcomes: reject, review or approve.
- Include deterministic, schema-fit, label-blind, harm-preserved, shrink-keeps-walking, shrink-never-adds, locally-smallest and strategy-conservation where applicable.
- source.kind must be claude and source.model must name the model you are actually using.
- Do not claim safety, exhaustive coverage or a proven global minimum.

For stitch-lab, available signals are:
registry, fileAgeMonths, authorizedUserOnly, phoneAgeDays, emailAgeDays, deviceIds24h, addressIds30d, addressType, ipType, docScore, fillSeconds, age.

For ward-circle, available signals are:
actionType, amount, runningTotal.
```

## What validation proves

- The JSON shape is strict.
- Ids and signal names follow the expected form.
- Stitch and Ward ids are unique.
- Stitch signals are declared at the proposal level.
- Signals exist in the selected world.
- Truth labels and strategy metadata are not policy signals.
- A Claude source names its model.

It does not prove the proposed strategy does harm, walks, shrinks correctly, prices fairly or belongs in the product. Those claims require implementation and tests.
