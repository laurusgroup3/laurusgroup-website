// Regression, 30 December 2026: internal documents were readable on live sites.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { isInternalPath } from "../functions/_shared/internal-files.js";
import { onRequest } from "../functions/_middleware.js";
const files = execFileSync("git", ["ls-files", "-z"], { cwd: new URL("..", import.meta.url) }).toString().split("\0").filter(Boolean);
const ask = async (path) => { let served = false; const r = await onRequest({ request: new Request("https://www.example.test" + path), env: {}, next: async () => { served = true; return new Response("page"); } }); return { served, status: r.status }; };

test("every internal file in this repository is refused by the site itself", async () => {
  const internal = files.filter((f) => /^(docs|tests|scripts|supabase|functions|tools)\/|(^|\/)\.|\.(md|sql)$|^(deploy-allowlist|security-access|package)\.json$/.test(f));
  assert.ok(internal.length > 5);
  for (const f of internal) { const a = await ask("/" + encodeURI(f).replace(/#/g, "%23")); assert.equal(a.served, false, f); assert.equal(a.status, 404, f); }
});
test("NEGATIVE: other ways of writing the same address are refused too", () => {
  for (const p of ["/README%2Emd", "/CLAUDE%2Emd", "/README", "/README/", "/readme.MD", "/DOCS/x", "//docs//x.html", "/%64ocs/x", "/%2564ocs/x", "/a/../docs/x", "/docs%2Fx", "/.env.example", "/.github/workflows/security.yml", "/x\\docs", "/%E0%A4%A", "/docs"]) assert.equal(isInternalPath(p), true, p);
});
test("the public site is untouched: every page and asset is still served", async () => {
  const pages = files.filter((f) => !f.includes("/") ? /\.(html|css|js|ico|png|xml|txt|webmanifest)$/.test(f) : /^(assets|images|fonts|css|js)\//.test(f) && !/\.md$/.test(f));
  assert.ok(pages.length > 3);
  for (const f of [...pages, "", "contact", ".well-known/security.txt"]) assert.equal(isInternalPath("/" + encodeURI(f)), false, f);
  assert.equal((await ask("/")).served, true);
  for (const f of pages.filter((x) => x.endsWith(".html"))) for (const m of readFileSync(new URL("../" + f, import.meta.url), "utf8").matchAll(/(?:src|href)="(?!https?:|\/\/|#|mailto:|tel:|data:)([^"#?]+)/g)) assert.equal(isInternalPath(new URL(m[1], "https://x.test/" + f).pathname), false, `${f} uses ${m[1]}`);
});
