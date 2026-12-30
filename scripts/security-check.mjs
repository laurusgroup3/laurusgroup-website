// Security check for this repository. Security is enforced by a check that fails, never by anyone remembering a rule.
//
// Fails (exit 1) when a file tracked by git:
//   - is a script this site does not use (scripts/site-scripts.json lists every one), so other software cannot be copied in;
//   - is a source map, or points at one;
//   - carries a value shaped like a live credential (the value is never printed).
// Run: node scripts/security-check.mjs        Tests: node --test scripts/security-check.test.mjs
import { execFileSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const SITE_SCRIPTS = JSON.parse(readFileSync(join(ROOT, "scripts", "site-scripts.json"), "utf8"));
export const SECRETS = [
  ["private key", /-----BEGIN (RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----/], ["payment live key", /\b[sr]k_live_[A-Za-z0-9]{20,}/], ["GitHub token", /\bgh[pousr]_[A-Za-z0-9]{36,}\b|\bgithub_pat_[A-Za-z0-9_]{50,}/],
  ["AWS access key", /\bAKIA[0-9A-Z]{16}\b/], ["secret API key", /\b(sk|rk|re|sb_secret)[-_][A-Za-z0-9_-]{32,}/], ["chat token", /\bxox[abprs]-[A-Za-z0-9-]{20,}/],
  ["password in a URL", /\b[a-z][a-z0-9+.-]{2,12}:\/\/[^\s:@/"'`]{2,40}:[^\s@/"'`${}<>*]{8,}@[a-z0-9.-]+\.[a-z]{2,}/i],
];
const SELF = /^scripts\/security-check(\.test)?\.mjs$/;

/** Findings for one file: [{ kind, detail }]. */
export function judge(file, text, allowed = SITE_SCRIPTS) {
  const out = [];
  if (/\.(m?js|cjs|ts|jsx|tsx|py|sql|wasm)$/.test(file) && !allowed.includes(file)) out.push({ kind: "restricted", detail: "a script this site does not list" });
  if (/\.map$/.test(file)) out.push({ kind: "source map", detail: "a source map file" });
  if (text === null || SELF.test(file)) return out;
  if (/\.(m?js|ts|html)$/.test(file)) {
    if (/\/[/*]#\s*sourceMappingURL=/.test(text)) out.push({ kind: "source map", detail: "points at a source map" });
  }
  for (const [kind, re] of SECRETS) if (re.test(text)) out.push({ kind: "secret", detail: kind });
  return out;
}

export function scan(root = ROOT) {
  // Findings a person has reviewed and the owner has approved: { file, kind, why, approvedBy, on }.
  let allow = [];
  try { allow = JSON.parse(readFileSync(join(root, "scripts", "security-allow.json"), "utf8")).allow.filter((a) => a.approvedBy && a.on); } catch { /* none */ }
  const files = execFileSync("git", ["ls-files", "-z"], { cwd: root, maxBuffer: 64 * 1024 * 1024 }).toString().split("\0").filter(Boolean);
  const findings = [];
  for (const f of files) {
    const binary = /\.(png|jpe?g|gif|webp|ico|pdf|woff2?|ttf|zip|gz|xlsx|wasm|mp4|mov)$/i.test(f);
    let text = null;
    if (!binary && existsSync(join(root, f))) { try { text = readFileSync(join(root, f), "utf8"); } catch { text = null; } }
    for (const x of judge(f, text)) if (!allow.some((a) => a.file === f && a.kind === x.kind)) findings.push({ file: f, ...x });
  }
  return findings;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const found = scan();
  if (found.length) { console.error(`Security check: REFUSED. ${found.length} finding${found.length === 1 ? "" : "s"}:`); for (const f of found) console.error(`  - ${f.file}: ${f.kind} (${f.detail})`); process.exit(1); }
  console.log("Security check: passed. No restricted content, source map or credential-shaped value in this repository.");
}
