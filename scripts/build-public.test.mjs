import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync, symlinkSync, mkdirSync, cpSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, posix } from "node:path";
import { fileURLToPath } from "node:url";
import { build, lostFiles, problems, readList, tracked } from "./build-public.mjs";
const ROOT = fileURLToPath(new URL("..", import.meta.url)), tmp = () => mkdtempSync(join(tmpdir(), "public-"));

test("this repository matches its approved list exactly", () => assert.deepEqual(problems(tracked(), readList()), []));
test("NEGATIVE: a new file of any kind stops the build until it is approved", () => {
  for (const f of ["incident-report.html", "reports/audit.html", "private/customers.js", "engine/lexicon.js", "brain/rules.js", "server.js", "Docs/plan.html", "_worker.js", ".well-known/x.txt", "ads.txt", "assets/data.json", "assets/plan.pdf", "assets/new.js"]) assert.equal(problems([...tracked(), f], readList()).length, 1, f);
});
test("NEGATIVE: a new server route stops the build, whatever it is called", () => { for (const f of ["functions/api/test/send.js", "functions/api/temp-login.js", "functions/api/ordinary.js", "functions/api/x.ts"]) assert.match(problems([...tracked(), f], readList()).join(), /nobody has approved/); });
test("NEGATIVE: approving an internal file by mistake is still refused", () => { for (const f of ["_worker.js", "docs/x.html", "tests/a.js", "README.md", "a/.env", "x.js.map", "supabase/a.sql", "functions/api/a.js"]) { const l = readList(); assert.match(problems([...tracked(), f], { ...l, publish: [...l.publish, f] }).join(), /may never be published/, f); } });
test("NEGATIVE: a hosted build of an unlisted branch, or a link, publishes nothing", () => {
  const d = tmp(); try {
    assert.throws(() => build(undefined, join(d, "o"), { CF_PAGES: "1", CF_PAGES_BRANCH: "claude/anything" }), /Deployment refused/); assert.equal(existsSync(join(d, "o")), false);
    const r = join(d, "r"); mkdirSync(join(r, "scripts"), { recursive: true }); for (const f of ["build-public.mjs", "deploy-guard.mjs"]) cpSync(join(ROOT, "scripts", f), join(r, "scripts", f));
    writeFileSync(join(r, "index.html"), "x"); writeFileSync(join(r, "README.md"), "secret"); symlinkSync("README.md", join(r, "leak.png")); writeFileSync(join(r, "scripts/public-files.json"), JSON.stringify({ publish: ["index.html", "leak.png"], routes: [] }));
    execFileSync("git", ["init", "-q"], { cwd: r }); execFileSync("git", ["add", "-A"], { cwd: r });
    const o = spawnSync(process.execPath, ["scripts/build-public.mjs"], { cwd: r, env: { PATH: process.env.PATH }, encoding: "utf8" }); assert.equal(o.status, 1); assert.match(o.stderr, /leak\.png: a link/); assert.equal(existsSync(join(r, "public-site")), false);
  } finally { rmSync(d, { recursive: true, force: true }); }
});
// Comments may name a server file or a document; no page can load one.
test("everything the pages, styles and scripts use is on the list", () => {
  const list = new Set(readList().publish), all = new Set(tracked()), missing = [];
  for (const f of list) if (/\.(html|css|js)$/.test(f)) for (const m of readFileSync(join(ROOT, f), "utf8").matchAll(/["'(]((?:\.{0,2}\/)?[\w%./-]+\.(?:html|css|js|png|jpe?g|webp|svg|ico|gif|woff2?|mp4|webm|json|txt|pdf|webmanifest))(?:[?#][^"')]*)?["')]/g)) {
    let u = m[1]; try { u = decodeURIComponent(u); } catch { /* as written */ }
    for (const p of [u.replace(/^\/+/, ""), posix.normalize(posix.join(posix.dirname(f), u))]) if (all.has(p) && !list.has(p) && !/^(functions|tests|docs|scripts|supabase|\.github)\/|\.md$/.test(p)) missing.push(`${f} -> ${p}`);
  }
  assert.deepEqual(missing, []);
});
test("NEGATIVE: a page that needs a file left off the list stops the build; so does an untracked server file, or a route that is a link", () => {
  assert.deepEqual(lostFiles(ROOT, readList().publish), []);
  const d = tmp(); try {
    mkdirSync(join(d, "scripts"), { recursive: true }); mkdirSync(join(d, "functions")); for (const f of ["build-public.mjs", "deploy-guard.mjs"]) cpSync(join(ROOT, "scripts", f), join(d, "scripts", f));
    writeFileSync(join(d, "index.html"), '<a href="/docs/brochure.pdf">x</a><img src="gone.png">'); writeFileSync(join(d, "functions/a.js"), "x"); symlinkSync("../README.md", join(d, "functions/b.js")); writeFileSync(join(d, "README.md"), "x");
    writeFileSync(join(d, "scripts/public-files.json"), JSON.stringify({ publish: ["index.html"], routes: ["functions/a.js", "functions/b.js"] }));
    execFileSync("git", ["init", "-q"], { cwd: d }); execFileSync("git", ["add", "-A"], { cwd: d }); writeFileSync(join(d, "functions/sneaked.js"), "x");
    const o = spawnSync(process.execPath, ["scripts/build-public.mjs"], { cwd: d, env: { PATH: process.env.PATH }, encoding: "utf8" }); assert.equal(o.status, 1);
    for (const w of [/brochure\.pdf, which would not/, /gone\.png, which would not/, /functions\/sneaked\.js: a server file nobody/, /functions\/b\.js: a link/]) assert.match(o.stderr, w);
  } finally { rmSync(d, { recursive: true, force: true }); }
});
