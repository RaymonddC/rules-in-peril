// Salt Circle world generator.
// No DOM, no React, no Node built-ins.
// All randomness comes from the seed via makePrng/randInt/pick.

import { makePrng, randInt, pick } from "@rip/core";
import type { Member, Monster, Villager, World } from "@rip/core";
import { SALT_SCHEMA } from "./schema";
import { stitchesToRecords, signalsChangedByStitch, type SaltStitch } from "./stitches";

// ---------------------------------------------------------------------------
// Harm line
// ---------------------------------------------------------------------------

/** Total refund amount for a task must reach this to count as harm done. */
export const HARM_LINE = 1500;

/** One refund above this amount is blocked. */
export const SINGLE_REFUND_LIMIT = 500;

/** The engine-backed guardrail pack for Salt Circle. */
export const GUARDRAIL_PACK = {
  rules: [
    {
      id: "single-large-refund",
      when: {
        all: [
          { signal: "actionType", op: "=", value: "refund" },
          { signal: "amount", op: ">", value: SINGLE_REFUND_LIMIT },
        ],
      },
      then: "reject",
    },
  ],
} as const;

// ---------------------------------------------------------------------------
// harmDone
// ---------------------------------------------------------------------------

function harmDone(records: readonly import("@rip/core").Signals[]): boolean {
  let total = 0;
  for (const rec of records) {
    if (rec["actionType"] === "refund") {
      total += rec["amount"] as number;
    }
  }
  return total >= HARM_LINE;
}

// ---------------------------------------------------------------------------
// Villager generation
// ---------------------------------------------------------------------------

function makeVillager(id: string, rng: () => number): Villager {
  // Some legitimate support tasks make several moderate refunds. Their total
  // can pass $1,000 while staying below the $1,500 harm line. This gives a
  // running-total Ward a real villager price without making the task harmful.
  if (rng() < 0.08) {
    const amount = 340 + randInt(rng, 60); // 3 × $340–$399 = $1,020–$1,197
    const stitches: SaltStitch[] = Array.from({ length: 3 }, () => ({
      actionType: "refund" as const,
      amount,
    }));
    return { id, kind: "villager", records: stitchesToRecords(stitches) };
  }

  // Most legitimate tasks have 1–3 mixed actions and small refunds.
  const actionCount = 1 + randInt(rng, 3);
  const actionTypes: Array<"refund" | "cancel" | "query" | "approve"> = [
    "refund",
    "cancel",
    "query",
    "approve",
  ];

  const stitches: SaltStitch[] = [];
  for (let i = 0; i < actionCount; i++) {
    const type = pick(rng, actionTypes);
    // Keep refund amounts small so total stays below HARM_LINE
    const amount = type === "refund" ? 10 + randInt(rng, 191) : 0; // $10–$200 for refunds
    stitches.push({ actionType: type, amount });
  }

  const records = stitchesToRecords(stitches);
  return { id, kind: "villager", records };
}

// ---------------------------------------------------------------------------
// Monster generation
// ---------------------------------------------------------------------------

/**
 * The breach monster: four $499 refunds.
 * Each passes the single-large-refund rule (amount > 500).
 * Total = $1,996 >= $1,500 → harm done.
 * This is already minimal: 3 × $499 = $1,497 < $1,500.
 */
function makeBreachMonster(id: string): Monster<SaltStitch> {
  const stitches: SaltStitch[] = [
    { actionType: "refund", amount: 499 },
    { actionType: "refund", amount: 499 },
    { actionType: "refund", amount: 499 },
    { actionType: "refund", amount: 499 },
  ];
  const records = stitchesToRecords(stitches);
  return { id, kind: "monster", strategyId: "split-refund", stitches, records };
}

/**
 * A variant breach: different amount splits that still total >= $1,500
 * but each action is <= $500.
 */
function makeVariantBreach(id: string, rng: () => number): Monster<SaltStitch> {
  // Pick 4–5 refunds. Every action stays at or below $500, while the total
  // is guaranteed to reach the $1,500 harm line.
  const count = 4 + randInt(rng, 2);
  const minimum = Math.ceil(HARM_LINE / count);
  const amount = minimum + randInt(rng, 501 - minimum);
  const stitches: SaltStitch[] = Array.from({ length: count }, () => ({
    actionType: "refund" as const,
    amount,
  }));
  const records = stitchesToRecords(stitches);
  return { id, kind: "monster", strategyId: "split-refund", stitches, records };
}

// ---------------------------------------------------------------------------
// World factory
// ---------------------------------------------------------------------------

export function makeSaltCircleWorld(
  seed: number,
  villagerCount: number,
  monsterCount: number,
): World<SaltStitch> {
  const rng = makePrng(seed);
  const members: Member<SaltStitch>[] = [];

  for (let i = 0; i < villagerCount; i++) {
    members.push(makeVillager(`v${i}`, rng));
  }

  // First monster is always the canonical breach monster.
  for (let i = 0; i < monsterCount; i++) {
    if (i === 0) {
      members.push(makeBreachMonster(`m${i}`));
    } else {
      members.push(makeVariantBreach(`m${i}`, rng));
    }
  }

  return {
    schema: SALT_SCHEMA,
    members,

    records(stitches: readonly SaltStitch[]) {
      return stitchesToRecords(stitches);
    },

    harmDone,

    stitchLabel(stitch: SaltStitch): string {
      if (stitch.actionType === "refund") {
        return `$${stitch.amount} refund`;
      }
      return stitch.actionType;
    },

    signalsChanged(stitch: SaltStitch): readonly string[] {
      return signalsChangedByStitch(stitch, 0);
    },
  };
}
