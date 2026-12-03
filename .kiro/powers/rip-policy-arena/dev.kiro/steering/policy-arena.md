# RIP policy-arena conventions

- Use only synthetic RIP worlds and signals.
- Keep world, rules path and seed identical between `run_lab` and `explain_monster`.
- Ordered rules use first match; default is approve.
- Reject and review both count as caught.
- Truth labels and strategy ids never become policy signals.
- Report villager rejection and review separately.
- Say “the smallest found by the search,” never a proven minimum.
- Coverage and Pareto status are evidence, not proof of safety or completeness.
- Do not include timestamps, hostnames, absolute paths, secrets or personal data.
- Do not translate a monster into instructions for bypassing a real system.
