#!/usr/bin/env node
// Runs every committed rule pack, replays the crypt, writes one deterministic
// report and exits 1 when validation fails or a retained monster rises.

import { writeCompleteReport } from "./report";

const result = writeCompleteReport(process.cwd());
if (!result.ok) {
  console.error("RIP report failed:");
  for (const error of result.errors) console.error(`  - ${error}`);
  process.exit(1);
}

process.stdout.write(result.evidence.markdown + "\n");
console.error("Report written to reports/latest.md");
console.error(
  `Crypt: ${result.evidence.crypt.caught} caught, ${result.evidence.crypt.rose} rose.`,
);
process.exit(result.evidence.exitCode);
