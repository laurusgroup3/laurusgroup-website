import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, posix } from "node:path";
import { build, isPublic, tracked } from "./build-public.mjs";
test("nothing internal is ever published", () => { for (const f of ["README.md", "CLAUDE.md", "docs/a.html", "docs/plan.md", "tests/x.js", "supabase/migrations/1.sql", ".env.example", ".github/workflows/a.yml", "security-access.json", "package.json", "notes.txt", "report.pdf", "data.csv", "assets/readme.md", "assets/x.js.map", "scripts/a.mjs", "vite.config.js", "wrangler.toml", "assets/.hidden/x.png"]) assert.equal(isPublic(f), false, f); });
test("every page, and everything the pages and styles use, is in the published folder", () => {
  const out = mkdtempSync(join(tmpdir(), "public-")); try {
    const files = build(undefined, out), has = (p) => existsSync(join(out, p)) || existsSync(join(out, `${p}.html`)) || existsSync(join(out, p, "index.html"));
    assert.deepEqual(tracked().filter((f) => f.endsWith(".html") && !/^(docs|tests?|supabase|scripts|functions|src)\//.test(f)).filter((f) => !files.includes(f)), []);
    const missing = [];
    for (const f of files.filter((x) => /\.(html|css)$/.test(x))) {
      const text = readFileSync(join(out, f), "utf8"), re = f.endsWith(".css") ? /url\(["']?([^"')]+)/g : /(?:src|href|poster)="([^"]+)"/g;
      for (const m of text.matchAll(re)) { const u = m[1].split(/[?#]/)[0]; if (!u || /^(https?:|\/\/|data:|mailto:|tel:|javascript:|blob:)/.test(u) || /[${}]/.test(u) || u.startsWith("/api/") || u.startsWith("/cdn-cgi/")) continue; let p; try { p = decodeURIComponent(u); } catch { p = u; } p = p.startsWith("/") ? p.slice(1) : posix.normalize(posix.join(posix.dirname(f), p)); if (p && p !== "." && !has(p) && existsSync(new URL(`../${p.split("/").map(encodeURIComponent).join("/")}`, import.meta.url))) missing.push(`${f} -> ${u}`); }
    }
    assert.deepEqual(missing, []); assert.ok(readdirSync(out).includes("index.html"));
  } finally { rmSync(out, { recursive: true, force: true }); }
});
