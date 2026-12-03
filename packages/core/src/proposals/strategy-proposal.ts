import { z } from "zod";

const IdentifierSchema = z.string().regex(
  /^[a-z][a-z0-9-]{1,63}$/,
  "Use a lowercase dashed id, 2–64 characters.",
);

const SignalNameSchema = z.string().regex(
  /^[a-z][A-Za-z0-9]{0,63}$/,
  "Use a signal name that starts with a lowercase letter.",
);

const SignalValueSchema = z.union([z.string(), z.number().finite(), z.boolean()]);
const OpSchema = z.enum(["=", "!=", "<", "<=", ">", ">="]);
const OutcomeSchema = z.enum(["reject", "review", "approve"]);

const ConditionSchema = z.object({
  signal: SignalNameSchema,
  op: OpSchema,
  value: SignalValueSchema,
}).strict();

const WhenSchema = z.union([
  ConditionSchema,
  z.object({ all: z.array(ConditionSchema).min(1).max(8) }).strict(),
]);

const ProposedWardSchema = z.object({
  id: IdentifierSchema,
  label: z.string().min(3).max(100),
  when: WhenSchema,
  then: OutcomeSchema,
  rationale: z.string().min(10).max(500),
}).strict();

const StitchProposalSchema = z.object({
  id: IdentifierSchema,
  label: z.string().min(3).max(100),
  kind: z.enum(["borrowed", "invented", "action", "state", "other"]),
  signalsChanged: z.array(SignalNameSchema).min(1).max(16),
}).strict();

const RequiredPropertySchema = z.enum([
  "deterministic",
  "schema-fit",
  "label-blind",
  "harm-preserved",
  "shrink-keeps-walking",
  "shrink-never-adds",
  "locally-smallest",
  "strategy-conservation",
]);

export const StrategyProposalSchema = z.object({
  version: z.literal(1),
  id: IdentifierSchema,
  worldId: IdentifierSchema,
  title: z.string().min(3).max(100),
  summary: z.string().min(20).max(800),
  harmPredicate: z.string().min(15).max(600),
  signalsChanged: z.array(SignalNameSchema).min(1).max(32),
  stitches: z.array(StitchProposalSchema).min(1).max(32),
  candidateWards: z.array(ProposedWardSchema).max(8),
  requiredProperties: z.array(RequiredPropertySchema).min(1),
  source: z.object({
    kind: z.enum(["example", "human", "claude", "kiro", "other"]),
    model: z.string().min(2).max(100).optional(),
    note: z.string().max(300).optional(),
  }).strict(),
}).strict().superRefine((proposal, context) => {
  const reserved = new Set(["truthLabel", "monster", "villager", "strategyId"]);
  const topSignals = new Set<string>();
  for (const [index, signal] of proposal.signalsChanged.entries()) {
    if (reserved.has(signal)) {
      context.addIssue({
        code: "custom",
        path: ["signalsChanged", index],
        message: `"${signal}" is metadata, not a policy signal.`,
      });
    }
    if (topSignals.has(signal)) {
      context.addIssue({
        code: "custom",
        path: ["signalsChanged", index],
        message: `Signal "${signal}" is listed more than once.`,
      });
    }
    topSignals.add(signal);
  }

  const stitchIds = new Set<string>();
  for (const [stitchIndex, stitch] of proposal.stitches.entries()) {
    if (stitchIds.has(stitch.id)) {
      context.addIssue({
        code: "custom",
        path: ["stitches", stitchIndex, "id"],
        message: `Stitch id "${stitch.id}" is duplicated.`,
      });
    }
    stitchIds.add(stitch.id);

    const stitchSignals = new Set<string>();
    for (const [signalIndex, signal] of stitch.signalsChanged.entries()) {
      if (!topSignals.has(signal)) {
        context.addIssue({
          code: "custom",
          path: ["stitches", stitchIndex, "signalsChanged", signalIndex],
          message: `Stitch signal "${signal}" is missing from top-level signalsChanged.`,
        });
      }
      if (stitchSignals.has(signal)) {
        context.addIssue({
          code: "custom",
          path: ["stitches", stitchIndex, "signalsChanged", signalIndex],
          message: `Stitch signal "${signal}" is listed more than once.`,
        });
      }
      stitchSignals.add(signal);
    }
  }

  const wardIds = new Set<string>();
  for (const [wardIndex, ward] of proposal.candidateWards.entries()) {
    if (wardIds.has(ward.id)) {
      context.addIssue({
        code: "custom",
        path: ["candidateWards", wardIndex, "id"],
        message: `Ward id "${ward.id}" is duplicated.`,
      });
    }
    wardIds.add(ward.id);
  }

  const properties = new Set<string>();
  for (const [index, property] of proposal.requiredProperties.entries()) {
    if (properties.has(property)) {
      context.addIssue({
        code: "custom",
        path: ["requiredProperties", index],
        message: `Property "${property}" is listed more than once.`,
      });
    }
    properties.add(property);
  }

  if (proposal.source.kind === "claude" && !proposal.source.model) {
    context.addIssue({
      code: "custom",
      path: ["source", "model"],
      message: "Name the Claude model that produced the proposal.",
    });
  }
});

export type StrategyProposal = z.infer<typeof StrategyProposalSchema>;

export type StrategyProposalResult =
  | { ok: true; proposal: StrategyProposal }
  | { ok: false; errors: readonly string[] };

function conditionSignals(ward: StrategyProposal["candidateWards"][number]): string[] {
  return "all" in ward.when
    ? ward.when.all.map((condition) => condition.signal)
    : [ward.when.signal];
}

/** Validate unknown JSON and, when supplied, enforce a world's signal schema. */
export function parseStrategyProposal(
  input: unknown,
  availableSignals?: readonly string[],
): StrategyProposalResult {
  const result = StrategyProposalSchema.safeParse(input);
  if (!result.success) {
    return {
      ok: false,
      errors: result.error.issues.map((issue) => {
        const path = issue.path.length > 0 ? `${issue.path.join(".")}: ` : "";
        return `${path}${issue.message}`;
      }),
    };
  }

  if (availableSignals) {
    const available = new Set(availableSignals);
    const errors: string[] = [];
    for (const signal of result.data.signalsChanged) {
      if (!available.has(signal)) errors.push(`Unknown world signal "${signal}".`);
    }
    for (const ward of result.data.candidateWards) {
      for (const signal of conditionSignals(ward)) {
        if (!available.has(signal)) {
          errors.push(`Ward "${ward.id}" reads unknown world signal "${signal}".`);
        }
      }
    }
    if (errors.length > 0) return { ok: false, errors };
  }

  return { ok: true, proposal: result.data };
}
