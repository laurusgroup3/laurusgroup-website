import test from "node:test";
import assert from "node:assert/strict";
import { onRequest } from "../functions/_middleware.js";

const PROJECT = "laurusgroup", LIVE = ["laurusgroup.co.uk", "www.laurusgroup.co.uk"], PREVIEWS_HAVE_ACCESS = false;
const ask = async (url) => {
  let reached = false;
  const res = await onRequest({ request: new Request(url), env: {}, next: async () => { reached = true; return new Response("page"); } });
  return { status: res.status, mark: res.headers.get("X-Laurus-Private"), reached };
};
test("Cloudflare's own addresses are refused on every path, however written", async () => {
  const hosts = [`${PROJECT}.pages.dev`, `${PROJECT.toUpperCase()}.PAGES.DEV`, `${PROJECT}.pages.dev.`, ...(PREVIEWS_HAVE_ACCESS ? [] : [`abcd1234.${PROJECT}.pages.dev`, `claude-new-work.${PROJECT}.pages.dev`])];
  for (const h of hosts) for (const p of ["/", "/index.html", "/api/config", "/assets/x.js", "/README.md"]) assert.deepEqual(await ask(`https://${h}${p}`), { status: 403, mark: "1", reached: false }, h + p);
});
test("the live website is untouched", async () => {
  for (const h of LIVE) { const r = await ask(`https://${h}/`); assert.equal(r.reached, true, h); assert.equal(r.status, 200); }
  assert.equal((await ask("https://notpages.dev/")).reached, true);
});
