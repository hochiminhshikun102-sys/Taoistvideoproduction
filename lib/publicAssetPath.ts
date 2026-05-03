/**
 * Paths for files in `/public` when the app is hosted under a subpath (GitHub Pages).
 * CI sets `NEXT_PUBLIC_BASE_PATH` (e.g. `/repo-name`). Omit for Vercel root or local dev.
 */
export function publicAssetPath(path: string): string {
  const trimmed = path.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const raw = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || "";
  const base = raw.replace(/\/$/, "");
  const p = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return base ? `${base}${p}` : p;
}
