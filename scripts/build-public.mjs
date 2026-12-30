// Builds the folder Cloudflare publishes: only files the owner's repository names, one by one (owner, 30 December 2026).
//   node scripts/build-public.mjs            build public-site/
//   node scripts/build-public.mjs --list     rewrite scripts/public-files.json from what is here now, for a person to review
// Nothing is public by default. A file that is neither named in "publish" nor internal by its place stops the build, and is
// named, so nothing is published by accident and nothing needed is left out in silence. The same goes for server routes.
// Cloudflare Pages settings (both together): build command "node scripts/build-public.mjs", output folder "public-site",
// and the variable NODE_VERSION = 22. functions/ stays at the top of the repository, where Cloudflare looks for it.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, posix, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { hostedBuildRefusal } from "./deploy-guard.mjs";
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), ".."), LIST = "scripts/public-files.json";
const INTERNAL_FOLDERS = ["docs/", "tests/", "scripts/", "supabase/", "worker/", ".github/", ".vscode/"];
const INTERNAL_FILES = /^(\.[^/]+|[^/]+\.md|package(-lock)?\.json|deploy-allowlist\.json|security-access\.json|brand-register\.json)$/;
const NEVER = /(^|\/)(_worker\.js|\.[^/]+)(\/|$)|\.(md|sql|map|env|key|pem|log|bak|csv|xlsx?|docx?|ya?ml|toml|sh|py|ts)$/i;
const isRoute = (f) => f.startsWith("functions/");

export const tracked = (root = ROOT) => execFileSync("git", ["ls-files", "-z"], { cwd: root, maxBuffer: 2 ** 26 }).toString().split("\0").filter(Boolean);
export const readList = (root = ROOT) => JSON.parse(readFileSync(join(root, LIST), "utf8"));

/** Everything wrong with a set of tracked files against the approved list. Empty when it may be published. */
export function problems(files, list) {
  const publish = new Set(list.publish), routes = new Set(list.routes), leave = new Set(list.leaveOut || []), out = [];
  for (const f of files) {
    if (publish.has(f)) { if (NEVER.test(f) || INTERNAL_FOLDERS.some((d) => f.startsWith(d)) || isRoute(f)) out.push(`${f}: may never be published`); continue; }
    if (isRoute(f)) { if (!routes.has(f)) out.push(`${f}: a server file nobody has approved`); continue; }
    if (leave.has(f) || INTERNAL_FILES.test(f) || INTERNAL_FOLDERS.some((d) => f.startsWith(d))) continue;
    out.push(`${f}: not on the approved list`);
  }
  for (const f of [...publish, ...routes]) if (!files.includes(f)) out.push(`${f}: on the approved list but missing`);
  if (!publish.has("index.html")) out.push("index.html: missing from the approved list");
  return out;
}

/** Files a published page or style asks for that would not be there. */
export function lostFiles(root, publish) {
  const have = new Set(publish), lost = [];
  for (const f of publish.filter((x) => /\.(html|css)$/.test(x) && existsSync(join(root, x)))) {
    const text = readFileSync(join(root, f), "utf8").replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, ""), find = f.endsWith(".css") ? /url\(\s*["']?([^"')]+)/g : /\s(?:src|href|poster)\s*=\s*["']([^"'<>{}$]+)["']/g;
    for (const m of text.matchAll(find)) {
      let u = m[1].trim().split(/[?#]/)[0]; if (!u || /^([a-z][a-z0-9+.-]*:|\/\/)/i.test(u) || /^\/(api|cdn-cgi)\//.test(u)) continue;
      try { u = decodeURIComponent(u); } catch { /* as written */ }
      const p = (u.startsWith("/") ? posix.normalize(u).slice(1) : posix.normalize(posix.join(posix.dirname(f), u))).replace(/\/$/, "").replace(/^\.$/, "");
      if (p && ![p, `${p}.html`, `${p}/index.html`].some((x) => have.has(x))) lost.push(`${f}: uses ${m[1]}, which would not be published`);
    }
  }
  return [...new Set(lost)];
}

export function build(root = ROOT, out = join(root, "public-site"), env = process.env) {
  rmSync(out, { recursive: true, force: true });
  const refusal = hostedBuildRefusal(env, root); if (refusal) throw new Error(refusal);
  const list = readList(root), files = tracked(root), wrong = problems(files, list), base = realpathSync(root) + sep;
  const walk = (d, b = "") => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name), `${b}${e.name}/`) : [`${b}${e.name}`]));
  // What is really in functions/ counts, not only what git knows: an install step can put a file there.
  if (existsSync(join(root, "functions"))) for (const f of walk(join(root, "functions"), "functions/")) if (!f.startsWith("functions/node_modules/") && !list.routes.includes(f) && files.indexOf(f) < 0) wrong.push(`${f}: a server file nobody has approved`);
  wrong.push(...lostFiles(root, list.publish));
  for (const f of [...list.publish, ...list.routes]) { try { if (!lstatSync(join(root, f)).isFile() || !realpathSync(join(root, f)).startsWith(base)) wrong.push(`${f}: a link, not a file`); } catch { /* already reported as missing */ } }
  if (wrong.length) throw new Error(`Nothing was built.\n - ${wrong.join("\n - ")}\nIf a file is right, run with --list and have the change reviewed.`);
  for (const f of list.publish) { mkdirSync(dirname(join(out, f)), { recursive: true }); cpSync(join(root, f), join(out, f)); }
  if (walk(out).sort().join("\n") !== [...list.publish].sort().join("\n")) { rmSync(out, { recursive: true, force: true }); throw new Error("The built folder is not exactly the approved list."); }
  return list.publish;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv[2] === "--list") {
      let old = {}; try { old = readList(); } catch { /* first time */ }
      const leaveOut = old.leaveOut || [], files = tracked(), pub = files.filter((f) => !isRoute(f) && !leaveOut.includes(f) && !INTERNAL_FILES.test(f) && !INTERNAL_FOLDERS.some((d) => f.startsWith(d)) && !NEVER.test(f));
      writeFileSync(join(ROOT, LIST), `${JSON.stringify({ note: "Every file this site may publish, and every server file it may run. Each change is reviewed by someone who did not make it.", publish: pub, routes: files.filter(isRoute), leaveOut }, null, 1)}\n`); console.log("List rewritten. Read the difference before committing it.");
    } else console.log(`public-site: ${build().length} files, exactly the approved list.`);
  } catch (e) { console.error(`BUILD REFUSED: ${e.message}`); process.exit(1); }
}
