import { describe, expect, it } from "vitest";
import type { DefenseObjectives } from "./types";
import {
  dominates,
  paretoDominators,
  paretoFrontier,
  type ObjectiveCandidate,
} from "./pareto";

function objectives(
  residualWalkers: number,
  villagersRejected: number,
  villagersReview: number,
  conditionCount = 1,
  newSignalCount = 1,
): DefenseObjectives {
  return {
    residualWalkers,
    villagersRejected,
    villagersReview,
    conditionCount,
    newSignalCount,
  };
}

describe("Pareto defenses", () => {
  const candidates: ObjectiveCandidate[] = [
    { id: "reject", objectives: objectives(0, 10, 0) },
    { id: "expensive-reject", objectives: objectives(0, 20, 0) },
    { id: "review", objectives: objectives(0, 0, 20) },
    { id: "incomplete", objectives: objectives(5, 0, 0) },
  ];

  it("marks a no-worse, strictly-better defense as a dominator", () => {
    expect(dominates(candidates[0]!.objectives, candidates[1]!.objectives)).toBe(true);
    expect(dominates(candidates[1]!.objectives, candidates[0]!.objectives)).toBe(false);
    expect(paretoDominators(candidates).get("expensive-reject")).toEqual(["reject"]);
  });

  it("keeps real trade-offs on the frontier in input order", () => {
    expect(paretoFrontier(candidates).map((candidate) => candidate.id)).toEqual([
      "reject",
      "review",
      "incomplete",
    ]);
  });

  it("does not let equal vectors dominate each other", () => {
    const equal = [
      { id: "one", objectives: objectives(0, 1, 2) },
      { id: "two", objectives: objectives(0, 1, 2) },
    ];
    expect(paretoFrontier(equal).map((candidate) => candidate.id)).toEqual(["one", "two"]);
  });

  it("returns an empty frontier for no candidates and rejects duplicate ids", () => {
    expect(paretoFrontier([])).toEqual([]);
    expect(() => paretoFrontier([
      { id: "same", objectives: objectives(0, 0, 0) },
      { id: "same", objectives: objectives(1, 0, 0) },
    ])).toThrow(/duplicated/);
  });
});
