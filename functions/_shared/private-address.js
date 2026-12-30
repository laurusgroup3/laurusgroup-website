// Cloudflare's own addresses for this site (project.pages.dev and every preview) are private (owner, 30 December 2026, 07:24).
// Cloudflare publishes them to anyone unless an Access policy is added by hand; this closes them in the site itself, so a new
// preview is private from its first second. The live domain is never affected. `previewsHaveAccess` is true only where every
// preview has been proved, signed out, to ask for the Cloudflare sign-in: there, only the bare address is refused here.
const PAGES = /(^|\.)pages\.dev$/;

export function isPrivateAddress(requestUrl, previewsHaveAccess = false) {
  let host;
  try { host = new URL(requestUrl).hostname.toLowerCase().replace(/\.+$/, ""); } catch { return true; }
  if (!PAGES.test(host)) return false;
  return !(previewsHaveAccess && host.split(".").length > 3);
}

export const privateAddress = () => new Response("This address is private.", { status: 403, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex", "X-Laurus-Private": "1" } });
