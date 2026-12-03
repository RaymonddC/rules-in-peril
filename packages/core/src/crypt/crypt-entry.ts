import { z } from "zod";

const StableIdSchema = z.string()
  .regex(/^[a-z][a-z0-9-]{1,127}$/, "Use a stable lowercase dashed id.")
  .refine((value) => !/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(value), "UUID-style ids are not stable content ids.")
  .refine((value) => !/\d{4}-\d{2}-\d{2}/.test(value), "Timestamps and dates are not stable content ids.");

const PolicyIdSchema = z.string()
  .regex(/^[A-Za-z][A-Za-z0-9:-]{1,127}$/, "Use a stable policy id.")
  .refine((value) => !value.includes("::"), "Policy id is malformed.");

export const RulesPathSchema = z.string().superRefine((value, context) => {
  if (!/^rules\/[A-Za-z0-9][A-Za-z0-9._-]*\.json$/.test(value)) {
    context.addIssue({
      code: "custom",
      message: "Use a workspace-relative JSON path directly under rules/.",
    });
  }
  if (
    value.includes("..") ||
    value.includes("\\") ||
    value.startsWith("/") ||
    /^[A-Za-z]:/.test(value) ||
    value.includes("://")
  ) {
    context.addIssue({ code: "custom", message: "Path traversal, absolute paths and URLs are forbidden." });
  }
});

export const CryptEntrySchema = z.object({
  version: z.literal(1),
  id: StableIdSchema,
  worldId: z.enum(["stitch-lab", "ward-circle"]),
  seed: z.number().int().min(0).max(0xffffffff),
  strategyId: StableIdSchema,
  rulesPath: RulesPathSchema,
  monsterId: StableIdSchema,
  stitches: z.array(z.unknown()).min(1),
  caughtBy: z.object({
    policyId: PolicyIdSchema,
    policyVersion: z.string().regex(/^rules-[0-9a-f]{8}$/, "Expected a deterministic RulePolicy version."),
    outcome: z.enum(["reject", "review"]),
    reasonId: StableIdSchema,
  }).strict(),
}).strict();

export type CryptEntryV1<S = unknown> = Omit<z.infer<typeof CryptEntrySchema>, "stitches"> & {
  readonly stitches: readonly S[];
};

export type CryptEntryResult =
  | { ok: true; entry: CryptEntryV1 }
  | { ok: false; errors: readonly string[] };

export function parseCryptEntry(input: unknown): CryptEntryResult {
  const result = CryptEntrySchema.safeParse(input);
  if (!result.success) {
    return {
      ok: false,
      errors: result.error.issues.map((issue) => {
        const path = issue.path.length > 0 ? `${issue.path.join(".")}: ` : "";
        return `${path}${issue.message}`;
      }),
    };
  }
  return { ok: true, entry: result.data };
}
