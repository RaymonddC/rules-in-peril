import { matches, signalsRead } from "../rules/evaluate";
import { DEFAULT_OUTCOME } from "../rules/types";
import type { Condition, RuleSet, Signals, When } from "../rules/types";
import type { DecisionPolicy, PolicyContext, PolicyTraceEntry, PolicyVerdict } from "./types";

function canonicalCondition(condition: Condition): readonly unknown[] {
  return [condition.signal, condition.op, condition.value];
}

function canonicalWhen(when: When): readonly unknown[] {
  if ("all" in when) {
    return ["all", when.all.map(canonicalCondition)];
  }
  return ["condition", canonicalCondition(when)];
}

function canonicalRuleSet(ruleSet: RuleSet): string {
  return JSON.stringify(
    ruleSet.rules.map((rule) => [rule.id, canonicalWhen(rule.when), rule.then]),
  );
}

/** Small deterministic FNV-1a content hash. Not intended for security use. */
function contentVersion(value: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `rules-${hash.toString(16).padStart(8, "0")}`;
}

function assertUniqueReasonIds(ruleSet: RuleSet): void {
  const seen = new Set<string>();
  for (const rule of ruleSet.rules) {
    if (seen.has(rule.id)) {
      throw new Error(`Decision policy reason id "${rule.id}" is duplicated.`);
    }
    seen.add(rule.id);
  }
}

/** Adapt the existing ordered rule engine to the generic DecisionPolicy API. */
export function rulePolicy(ruleSet: RuleSet, id = "rules"): DecisionPolicy {
  assertUniqueReasonIds(ruleSet);

  const reasonIds = ruleSet.rules.map((rule) => rule.id);
  const readSignals = signalsRead(ruleSet);
  const version = contentVersion(canonicalRuleSet(ruleSet));

  return {
    id,
    version,
    reasonIds,
    readSignals,

    evaluate(signals: Signals, _context: PolicyContext): PolicyVerdict {
      const trace: PolicyTraceEntry[] = [];
      let fired = false;
      let outcome = DEFAULT_OUTCOME;
      let reasonId: string | null = null;

      for (const rule of ruleSet.rules) {
        if (fired) {
          trace.push({ reasonId: rule.id, reached: false, fired: false });
          continue;
        }

        const didMatch = matches(rule.when, signals);
        trace.push({ reasonId: rule.id, reached: true, fired: didMatch });
        if (didMatch) {
          fired = true;
          outcome = rule.then;
          reasonId = rule.id;
        }
      }

      return {
        outcome,
        ruleId: reasonId,
        reasonId,
        trace,
      };
    },
  };
}
