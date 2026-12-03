#!/usr/bin/env node
// Validates a build-time strategy proposal. It makes no network request and
// never reads an API key. File I/O stays in packages/cli.

import * as fs from "node:fs";
import * as path from "node:path";
import { parseStrategyProposal } from "@rip/core";
import { IGOR_SCHEMA } from "../../../apps/igor/world/schema";
import { SALT_SCHEMA } from "../../../apps/salt-circle/world/schema";

const fileArg = process.argv[2];
if (!fileArg) {
  console.error("Usage: npm run validate:strategy -- <proposal.json>");
  process.exit(1);
}

let input: unknown;
try {
  input = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), fileArg), "utf8"));
} catch (error) {
  console.error(`Could not read proposal JSON: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}

const firstPass = parseStrategyProposal(input);
if (!firstPass.ok) {
  console.error("Strategy proposal is invalid:");
  for (const error of firstPass.errors) console.error(`  - ${error}`);
  process.exit(1);
}

const worldSignals: Readonly<Record<string, readonly string[]>> = {
  "stitch-lab": Object.keys(IGOR_SCHEMA),
  "ward-circle": Object.keys(SALT_SCHEMA),
};
const availableSignals = worldSignals[firstPass.proposal.worldId];
if (!availableSignals) {
  console.error(
    `Unknown worldId "${firstPass.proposal.worldId}". Known worlds: ${Object.keys(worldSignals).join(", ")}.`,
  );
  process.exit(1);
}

const checked = parseStrategyProposal(input, availableSignals);
if (!checked.ok) {
  console.error("Strategy proposal does not fit the selected world:");
  for (const error of checked.errors) console.error(`  - ${error}`);
  process.exit(1);
}

const proposal = checked.proposal;
console.log(`Strategy proposal valid: ${proposal.id}`);
console.log(`World: ${proposal.worldId}`);
console.log(`Stitches: ${proposal.stitches.length}`);
console.log(`Signals changed: ${proposal.signalsChanged.join(", ")}`);
console.log(`Candidate Wards: ${proposal.candidateWards.length}`);
console.log(`Required properties: ${proposal.requiredProperties.join(", ")}`);
console.log(`Source: ${proposal.source.kind}${proposal.source.model ? ` (${proposal.source.model})` : ""}`);
console.log("Review required: validation does not approve the strategy or prove it safe or complete.");
