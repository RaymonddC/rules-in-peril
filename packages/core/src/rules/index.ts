// Rule engine types and functions
export type {
  Condition,
  Op,
  Outcome,
  ParseResult,
  Rule,
  RuleError,
  RuleSet,
  SignalSchema,
  SignalType,
  SignalValue,
  Signals,
  Verdict,
  When,
} from "./types";
export { DEFAULT_OUTCOME } from "./types";
export { parseRules } from "./parse";
export { evaluate, matches, runRules, signalsRead } from "./evaluate";

// Decision-policy abstraction
export type {
  DecisionPolicy,
  PolicyContext,
  PolicyTraceEntry,
  PolicyVerdict,
} from "../policy/types";
export { rulePolicy } from "../policy/rule-policy";

// World types and generation
export type {
  Member,
  Monster,
  OutcomeCounts,
  RecordVerdict,
  RuleHitCount,
  RunReport,
  Villager,
  WalkerSummary,
  World,
} from "../world/types";
export { makePrng, pick, randInt, runWorld, shuffle } from "../world/generate";
export { formatReport } from "../world/report";

// Adversarial arena: policy-aware runs, coverage and Night Watch rounds
export type {
  ArenaCoverage,
  ArenaDelta,
  ArenaRound,
  ArenaTrace,
  ReasonCoverage,
  SignalCoverage,
  StrategyCoverage,
} from "../arena/types";
export {
  makeArenaTrace,
  runArenaRound,
  runPolicyWorld,
} from "../arena/run-policy-world";
export { formatArenaTrace } from "../arena/report";

// Shrink
export { shrink, shrinkPolicy } from "../shrink/index";
export type { ShrinkResult } from "../shrink/index";

// Defense evaluation and Pareto frontier
export type {
  DefenseEvaluation,
  DefenseObjectives,
  ProposedDefense,
} from "../defense/types";
export type { ObjectiveCandidate } from "../defense/pareto";
export {
  dominates,
  paretoDominators,
  paretoFrontier,
} from "../defense/pareto";
export { evaluateDefenses } from "../defense/evaluate-defenses";

// Versioned crypt regression entries
export type {
  CryptEntryResult,
  CryptEntryV1,
} from "../crypt/crypt-entry";
export {
  CryptEntrySchema,
  RulesPathSchema,
  parseCryptEntry,
} from "../crypt/crypt-entry";

// Offline, validated strategy proposals for build-time AI or human review
export type {
  StrategyProposal,
  StrategyProposalResult,
} from "../proposals/strategy-proposal";
export {
  parseStrategyProposal,
  StrategyProposalSchema,
} from "../proposals/strategy-proposal";

// Pricing compatibility API
export { priceFixes } from "../pricing/index";
export type { PricedFix, ProposedFix } from "../pricing/index";
