// Security check for this repository. Security is enforced by a check that fails, never by anyone remembering a rule.
//
// Fails (exit 1) when a file tracked by git:
//   - is, or names, material that must never be in this repository (matched by fingerprint, so the list says nothing itself);
//   - is a source map, or points at one;
//   - carries a value shaped like a live credential (the value is never printed).
// Run: node scripts/security-check.mjs        Tests: node --test scripts/security-check.test.mjs
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const fingerprint = (s) => createHash("sha256").update(String(s)).digest("hex").slice(0, 24);
// Fingerprints only. Words in code and path segments are fingerprinted and compared; nothing here can be read back.
export const RESTRICTED_WORDS = new Set(["72e5a089b1e6aa1cfb121308", "16dd37481e92f5e895513176", "3d90852760e675c81c37d906", "4150ad22da9ca1db807d03f6", "b524ecfa5e4c7fca3bb0db1a", "d9ddedf7c0ba210439e5bd24", "2e4314f24a89e71731497618", "df40c60664cf81e8ac616660", "8a4ca2695da84d64d8c10315", "08618fb49515efde9337ec42", "39efdc0a11c093ba6ee8e746", "468892a07d1da0293f8a38ac", "3cc7efb4760f1ca137d26afc", "112e19b03a08f22a231f05fe", "f437abb8996f79dd31639c3d", "d7b826b70615cae6c18d12c4", "20550fefb2b170d114b3b3e7"]);
export const RESTRICTED_SEGMENTS = new Set(["2033a9fca12bae6761acdbf0", "83e8406b5e61f329f078ae33", "35caf33ec88fc1ac92e39b96", "727a4e70cc0c7b4b02367329"]);
export const SECRETS = [
  ["private key", /-----BEGIN (RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----/], ["payment live key", /\b[sr]k_live_[A-Za-z0-9]{20,}/], ["GitHub token", /\bgh[pousr]_[A-Za-z0-9]{36,}\b|\bgithub_pat_[A-Za-z0-9_]{50,}/],
  ["AWS access key", /\bAKIA[0-9A-Z]{16}\b/], ["secret API key", /\b(sk|rk|re|sb_secret)[-_][A-Za-z0-9_-]{32,}/], ["chat token", /\bxox[abprs]-[A-Za-z0-9-]{20,}/],
  ["password in a URL", /\b[a-z][a-z0-9+.-]{2,12}:\/\/[^\s:@/"'`]{2,40}:[^\s@/"'`${}<>*]{8,}@[a-z0-9.-]+\.[a-z]{2,}/i],
];
const SELF = /^scripts\/security-check(\.test)?\.mjs$/;

/** Findings for one file: [{ kind, detail }]. `lists` lets the tests use fingerprints of their own. */
export function judge(file, text, lists = { words: RESTRICTED_WORDS, segments: RESTRICTED_SEGMENTS }) {
  const out = [];
  if (String(file).split("/").some((seg) => lists.segments.has(fingerprint(seg)))) out.push({ kind: "restricted", detail: "a restricted file or folder name" });
  if (/\.map$/.test(file)) out.push({ kind: "source map", detail: "a source map file" });
  if (text === null || SELF.test(file)) return out;
  if (/\.(m?js|ts|html)$/.test(file)) {
    const words = new Set(text.match(/[A-Za-z_$][A-Za-z0-9_$]{5,40}/g) || []);
    for (const w of words) if (lists.words.has(fingerprint(w))) { out.push({ kind: "restricted", detail: "a restricted name" }); break; }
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
