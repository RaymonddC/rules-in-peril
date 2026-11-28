// Deterministic Markdown for attacker-versus-defender Night Watches.
// No file I/O, clock, locale formatting, machine paths or random ids.

import type { DefenseEvaluation } from "../defense/types";
import type { ArenaRound, ArenaTrace } from "./types";

function signed(value: number): string {
  return value > 0 ? `+${value}` : String(value);
}

function appendRound<S>(lines: string[], round: ArenaRound<S>): void {
  lines.push(`## Night Watch ${round.round + 1} — ${round.policy.id}`);
  lines.push(``);
  lines.push(`Policy version: \`${round.policy.version}\``);
  lines.push(``);
  lines.push(`| Result | Count |`);
  lines.push(`|---|---:|`);
  lines.push(`| Villagers | ${round.report.totals.villagers} |`);
  lines.push(`| Monsters | ${round.report.totals.monsters} |`);
  lines.push(`| Monsters caught | ${round.report.totals.caught} |`);
  lines.push(`| Monsters walked | ${round.report.totals.walked} |`);
  lines.push(`| Villagers rejected | ${round.report.byOutcome.reject.villagers} |`);
  lines.push(`| Villagers sent to review | ${round.report.byOutcome.review.villagers} |`);
  lines.push(``);

  if (round.deltaFromBaseline) {
    lines.push(`### Change from baseline`);
    lines.push(``);
    lines.push(`- Monsters walked: ${signed(round.deltaFromBaseline.walkers)}`);
    lines.push(`- Villagers rejected: ${signed(round.deltaFromBaseline.villagersRejected)}`);
    lines.push(`- Villagers sent to review: ${signed(round.deltaFromBaseline.villagersReview)}`);
    lines.push(``);
  }

  lines.push(`### Policy coverage`);
  lines.push(``);
  lines.push(`| Reason | Records reached | Records fired |`);
  lines.push(`|---|---:|---:|`);
  for (const reason of round.coverage.reasons) {
    lines.push(`| ${reason.reasonId} | ${reason.reachedRecords} | ${reason.firedRecords} |`);
  }
  if (round.coverage.reasons.length === 0) {
    lines.push(`| (default policy only) | 0 | 0 |`);
  }
  lines.push(``);

  lines.push(`### Signal coverage`);
  lines.push(``);
  lines.push(`| Signal | Policy reads it |`);
  lines.push(`|---|---|`);
  for (const signal of round.coverage.signals) {
    lines.push(`| ${signal.signal} | ${signal.read ? "yes" : "no"} |`);
  }
  lines.push(``);

  lines.push(`### Attack-strategy coverage`);
  lines.push(``);
  lines.push(`| Strategy | Generated | Caught | Walked |`);
  lines.push(`|---|---:|---:|---:|`);
  for (const strategy of round.coverage.strategies) {
    lines.push(
      `| ${strategy.strategyId} | ${strategy.generated} | ${strategy.caught} | ${strategy.walked} |`,
    );
  }
  if (round.coverage.strategies.length === 0) {
    lines.push(`| (none generated) | 0 | 0 | 0 |`);
  }
  lines.push(``);
  lines.push(
    `> Coverage shows what this Night Watch exercised; it does not prove the policy safe or the attack space complete.`,
  );
  lines.push(``);
}

function appendDefenses<S>(
  lines: string[],
  defenses: readonly DefenseEvaluation<S>[],
): void {
  lines.push(`## Wards — candidate policy defenses`);
  lines.push(``);
  if (defenses.length === 0) {
    lines.push(`No Wards were evaluated.`);
    lines.push(``);
    return;
  }

  lines.push(`| Ward | Status | Walkers | Villagers rejected | Δ rejected | Villagers review | Δ review | Conditions | New signals |`);
  lines.push(`|---|---|---:|---:|---:|---:|---:|---:|---:|`);
  for (const evaluation of defenses) {
    const status = evaluation.onParetoFrontier
      ? evaluation.objectives.residualWalkers === 0
        ? "Frontier · zero residual walkers"
        : "Frontier · incomplete"
      : `Dominated by ${evaluation.dominatedBy.join(", ")}`;
    const objective = evaluation.objectives;
    const delta = evaluation.round.deltaFromBaseline;
    lines.push(
      `| ${evaluation.defense.id}: ${evaluation.defense.label} | ${status} | ${objective.residualWalkers} | ${objective.villagersRejected} | ${signed(delta?.villagersRejected ?? 0)} | ${objective.villagersReview} | ${signed(delta?.villagersReview ?? 0)} | ${objective.conditionCount} | ${objective.newSignalCount} |`,
    );
  }
  lines.push(``);
  lines.push(
    `Frontier means no evaluated Ward is better on every measured objective. It does not mean the defense is complete or approved.`,
  );
  lines.push(``);
}

/** Format a baseline, candidate Wards and optional defended round. */
export function formatArenaTrace<S>(
  trace: ArenaTrace<S>,
  defenses: readonly DefenseEvaluation<S>[] = [],
): string {
  const lines: string[] = [];
  lines.push(`# RIP Night Watch`);
  lines.push(``);
  lines.push(`Seed: ${trace.seed}`);
  lines.push(``);

  const [baseline, ...laterRounds] = trace.rounds;
  if (baseline) appendRound(lines, baseline);
  appendDefenses(lines, defenses);
  for (const round of laterRounds) appendRound(lines, round);

  return lines.join("\n");
}
