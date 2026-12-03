import * as path from "node:path";
import { RulesPathSchema } from "@rip/core";

export type PathResult =
  | { ok: true; relativePath: string; absolutePath: string }
  | { ok: false; errors: readonly string[] };

export function resolveRulesPath(
  workspaceRoot: string,
  value: string,
): PathResult {
  const parsed = RulesPathSchema.safeParse(value);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map((issue) => issue.message),
    };
  }
  return resolveInside(workspaceRoot, value, "rules");
}

export function resolveInside(
  workspaceRoot: string,
  relativePath: string,
  allowedDirectory: "rules" | "crypt",
): PathResult {
  const root = path.resolve(workspaceRoot);
  const allowedRoot = path.resolve(root, allowedDirectory);
  const absolutePath = path.resolve(root, relativePath);
  const relation = path.relative(allowedRoot, absolutePath);
  if (
    relation === "" ||
    relation.startsWith(`..${path.sep}`) ||
    relation === ".." ||
    path.isAbsolute(relation)
  ) {
    return {
      ok: false,
      errors: [`Path must name a file inside ${allowedDirectory}/.`],
    };
  }
  const normalized = relativePath.replace(/\\/g, "/");
  if (!normalized.startsWith(`${allowedDirectory}/`)) {
    return {
      ok: false,
      errors: [`Path must start with ${allowedDirectory}/.`],
    };
  }
  return { ok: true, relativePath: normalized, absolutePath };
}
