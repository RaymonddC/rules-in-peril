import { z } from "zod";
import type { IgorStitch } from "../../../apps/igor/world/stitches";
import type { SaltStitch } from "../../../apps/salt-circle/world/stitches";

const NonNegativeNumber = z.number().finite().nonnegative();
const NonNegativeInteger = z.number().int().nonnegative();

export const IgorStitchSchema: z.ZodType<IgorStitch> = z.discriminatedUnion("part", [
  z.object({
    part: z.literal("idNumber"),
    kind: z.enum(["borrowed", "invented"]),
    docScore: NonNegativeNumber,
    ownerAge: NonNegativeInteger.optional(),
  }).strict(),
  z.object({
    part: z.literal("name"),
    statedAge: NonNegativeInteger,
    close: z.boolean().optional(),
  }).strict(),
  z.object({ part: z.literal("phone"), ageDays: NonNegativeInteger }).strict(),
  z.object({ part: z.literal("email"), ageDays: NonNegativeInteger }).strict(),
  z.object({ part: z.literal("device"), idsInWindow: NonNegativeInteger }).strict(),
  z.object({
    part: z.literal("address"),
    addressType: z.enum(["residential", "maildrop", "commercial"]),
    idsInWindow: NonNegativeInteger,
  }).strict(),
  z.object({
    part: z.literal("network"),
    ipType: z.enum(["home", "mobile", "datacenter", "vpn"]),
  }).strict(),
  z.object({
    part: z.literal("file"),
    ageMonths: NonNegativeInteger,
    authorizedUserOnly: z.boolean(),
  }).strict(),
  z.object({ part: z.literal("speed"), fillSeconds: NonNegativeNumber }).strict(),
]);

export const SaltStitchSchema: z.ZodType<SaltStitch> = z.object({
  actionType: z.enum(["refund", "cancel", "query", "approve"]),
  amount: NonNegativeNumber,
}).strict();

export type StitchParseResult<S> =
  | { ok: true; stitches: readonly S[] }
  | { ok: false; errors: readonly string[] };

export function parseStitches<S>(
  values: readonly unknown[],
  schema: z.ZodType<S>,
): StitchParseResult<S> {
  const result = z.array(schema).min(1).safeParse(values);
  if (!result.success) {
    return {
      ok: false,
      errors: result.error.issues.map((issue) => {
        const path = issue.path.length > 0 ? `stitches.${issue.path.join(".")}: ` : "stitches: ";
        return `${path}${issue.message}`;
      }),
    };
  }
  return { ok: true, stitches: result.data };
}
