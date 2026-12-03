---
name: run-rip-policy-arena
description: Run a seeded RIP Night Watch against Stitch Lab or Ward Circle, then explain one walker. Use for policy-arena, run-lab, Night Watch, or explain-monster requests.
---

# Run the RIP policy arena

1. Ask for the world, workspace-relative rules path and seed if any are missing.
2. Call `run_lab` with those exact values.
3. Report deterministic totals, coverage limitation and returned walker ids.
4. If the user requests an Autopsy, call `explain_monster` with the same world, rules path and seed plus the chosen walker id.
5. Say “the smallest found by the search.” Never claim a proven minimum.
6. Keep explanations inside RIP's synthetic signal model.
7. Keep villager rejection and review separate.
8. Do not translate a monster into instructions for bypassing a real system.
9. Claude or another model may explain the result; it must not recalculate or override tool evidence.
