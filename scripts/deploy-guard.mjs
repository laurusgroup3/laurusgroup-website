// Deployment guard: a development branch must never publish itself.
//
// A hosted build (Cloudflare sets CF_PAGES and CF_PAGES_BRANCH) is refused unless its branch is listed in
// deploy-allowlist.json at the top of the repository. The list is short, reviewed, and changed only with the owner's
// approval; every other branch fails its build, so nothing is published. Local builds and tests are unaffected.
// To take effect it must be run by the hosted build command: node scripts/deploy-guard.mjs

import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export function allowedBranches(root = ROOT) {
  try {
    const list = JSON.parse(readFileSync(join(root, "deploy-allowlist.json"), "utf8")).branches;
    return Array.isArray(list) ? list.filter((b) => typeof b === "string" && b && !b.includes("*")) : [];
  } catch { return []; }
}

/** A message when this hosted build must not happen, else null. */
export function hostedBuildRefusal(env = process.env, root = ROOT) {
  if (!env.CF_PAGES) return null;
  const branch = String(env.CF_PAGES_BRANCH || "").trim();
  if (branch && allowedBranches(root).includes(branch)) return null;
  return `Deployment refused: the branch "${branch || "(unnamed)"}" is not on this repository's deployment list (deploy-allowlist.json). Development branches are never published.`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const refusal = hostedBuildRefusal();
  if (refusal) { console.error(refusal); process.exit(1); }
  console.log("Deployment guard: this build may proceed.");
}
