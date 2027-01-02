// Internal files are never public (owner, 30 December 2026). These sites publish their whole repository folder, so notes,
// tests, database updates and settings would otherwise be served to anyone who asks for them by name.
const FOLDERS = new Set(["docs", "tests", "scripts", "supabase", "functions", "tools", "node_modules"]);
const FILES = /\.(md|sql|sh|py|toml|ya?ml|lock|mjs|log|bak)$|^(package(-lock)?|deploy-allowlist|security-access|brand-register|security-allow)\.json$/;

/** True when an address asks for an internal file, however it is written. An address that cannot be read is refused. */
export function isInternalPath(pathname) {
  let p = String(pathname);
  try { for (let i = 0; i < 4 && /%[0-9a-f]{2}/i.test(p); i += 1) p = decodeURIComponent(p); } catch { return true; }
  if (/%[0-9a-f]{2}/i.test(p) || /[\\\u0000]/.test(p)) return true;
  const parts = [];
  for (const s of p.toLowerCase().split("/")) { if (s === "..") parts.pop(); else if (s && s !== ".") parts.push(s); }
  if (!parts.length) return false;
  if (parts[0] === ".well-known") return false;
  if (parts.some((s) => s.startsWith("."))) return true;
  return FOLDERS.has(parts[0]) || FILES.test(parts[parts.length - 1]) || parts[0] === "readme" || parts[0] === "claude";
}

export const notFound = () => new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex" } });
