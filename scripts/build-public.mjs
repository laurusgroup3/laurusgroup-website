// Builds the folder Cloudflare should publish: public pages and assets only (owner, 30 December 2026, 05:29).
//   node scripts/build-public.mjs        writes public-site/ and refuses if anything internal would be in it
// Allow-list, not block-list: a file is published only if it is a page, an asset, or a named Cloudflare file.
// To switch on, in Cloudflare Pages: build command "node scripts/build-public.mjs", output folder "public-site".
// functions/ stays where it is: Cloudflare reads it from the repository, and never serves its source.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const INTERNAL = new Set(["docs", "tests", "test", "scripts", "supabase", "functions", "tools", "node_modules", "worker", "public-site", "src"]);
const TYPES = /\.(html|css|js|png|jpe?g|webp|gif|svg|ico|avif|woff2?|ttf|otf|mp4|webm|webmanifest)$/i;
const NAMED = new Set(["_headers", "_redirects", "_routes.json", "robots.txt", "sitemap.xml", "site.webmanifest", "manifest.json"]);
export function isPublic(file) {
  const p = file.split("/");
  if (p[0] === ".well-known") return true;
  if (p.some((s) => s.startsWith(".")) || (p.length > 1 && INTERNAL.has(p[0]))) return false;
  if (p.length === 1 && NAMED.has(p[0])) return true;
  if (/(^|\/)fonts\/(OFL|LICEN[CS]E)[^/]*\.txt$/.test(file)) return true; // font licences must travel with the fonts
  return TYPES.test(file) && !/\.(test|config|spec)\.js$/i.test(file);
}
export const tracked = (root = ROOT) => execFileSync("git", ["ls-files", "-z"], { cwd: root, maxBuffer: 2 ** 26 }).toString().split("\0").filter(Boolean);
export function build(root = ROOT, out = join(root, "public-site")) {
  rmSync(out, { recursive: true, force: true });
  const files = tracked(root).filter(isPublic).filter((f) => existsSync(join(root, f)));
  if (!files.includes("index.html")) throw new Error("No index.html: nothing would be published.");
  for (const f of files) { mkdirSync(dirname(join(out, f)), { recursive: true }); cpSync(join(root, f), join(out, f)); }
  const walk = (d, b = "") => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name), `${b}${e.name}/`) : [`${b}${e.name}`]));
  const wrong = walk(out).filter((f) => !isPublic(f)); if (wrong.length) throw new Error(`Refused: ${wrong.join(", ")}`);
  return files;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { const f = build(); console.log(`public-site: ${f.length} files. Left out: ${tracked().length - f.length}.`); }
