import { z } from "zod";
import { RulesPathSchema } from "@rip/core";

export const RunLabInputSchema = z.object({
  worldId: z.enum(["stitch-lab", "ward-circle"]),
  rulesPath: RulesPathSchema,
  seed: z.number().int().min(0).max(0xffffffff),
}).strict();

export const ExplainMonsterInputSchema = RunLabInputSchema.extend({
  monsterId: z.string().regex(/^m[0-9]+$/, "Use a generated monster id such as m17."),
}).strict();

export type RunLabToolInput = z.infer<typeof RunLabInputSchema>;
export type ExplainMonsterToolInput = z.infer<typeof ExplainMonsterInputSchema>;
