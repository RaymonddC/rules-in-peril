import type { SignalSchema, World } from "@rip/core";
import { makeIgorWorld } from "../../../apps/igor/world/index";
import { IGOR_SCHEMA } from "../../../apps/igor/world/schema";
import type { IgorStitch } from "../../../apps/igor/world/stitches";
import { makeSaltCircleWorld } from "../../../apps/salt-circle/world/index";
import { SALT_SCHEMA } from "../../../apps/salt-circle/world/schema";
import type { SaltStitch } from "../../../apps/salt-circle/world/stitches";
import { IgorStitchSchema, SaltStitchSchema } from "./world-codecs";
import type { z } from "zod";

export type WorldId = "stitch-lab" | "ward-circle";

export interface RegisteredWorld<S> {
  readonly id: WorldId;
  readonly signalSchema: SignalSchema;
  readonly villagers: number;
  readonly monsters: number;
  readonly stitchSchema: z.ZodType<S>;
  make(seed: number): World<S>;
}

export const STITCH_LAB: RegisteredWorld<IgorStitch> = {
  id: "stitch-lab",
  signalSchema: IGOR_SCHEMA,
  villagers: 880,
  monsters: 120,
  stitchSchema: IgorStitchSchema,
  make(seed) {
    return makeIgorWorld(seed, this.villagers, this.monsters);
  },
};

export const WARD_CIRCLE: RegisteredWorld<SaltStitch> = {
  id: "ward-circle",
  signalSchema: SALT_SCHEMA,
  villagers: 440,
  monsters: 60,
  stitchSchema: SaltStitchSchema,
  make(seed) {
    return makeSaltCircleWorld(seed, this.villagers, this.monsters);
  },
};

export const RULE_PACK_WORLDS = {
  "rules/starter-fintech.json": "stitch-lab",
  "rules/starter-fintech-ward-b.json": "stitch-lab",
  "rules/ward-circle-guardrails.json": "ward-circle",
} as const satisfies Readonly<Record<string, WorldId>>;

export function worldIdForRulesPath(rulesPath: string): WorldId | null {
  return (RULE_PACK_WORLDS as Readonly<Record<string, WorldId>>)[rulesPath] ?? null;
}

export function isWorldId(value: string): value is WorldId {
  return value === "stitch-lab" || value === "ward-circle";
}
