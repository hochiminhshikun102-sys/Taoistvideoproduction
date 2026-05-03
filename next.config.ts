import type { NextConfig } from "next";

/** Base URL for storefront product links (homepage → Shopify). Build-time from .env.local. */
function shopifyPublicStoreUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SHOPIFY_STORE_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  const raw = process.env.SHOPIFY_STORE_DOMAIN?.trim();
  if (!raw) return "";
  const admin = raw.match(/admin\.shopify\.com\/store\/([^/?#]+)/i);
  if (admin) return `https://${admin[1]}.myshopify.com`;
  let host = raw.replace(/^https?:\/\//i, "").split("/")[0];
  if (host && !host.includes(".")) host = `${host}.myshopify.com`;
  return host ? `https://${host}` : "";
}

const storefrontUrl = shopifyPublicStoreUrl();

// When Next loads this config (`next build` / `next dev`), log which storefront base URL is embedded in the client bundle.
if (storefrontUrl) {
  console.info(`[next.config] Storefront product links use: ${storefrontUrl}`);
} else {
  console.warn("[next.config] No SHOPIFY_STORE_DOMAIN or NEXT_PUBLIC_SHOPIFY_STORE_URL — homepage Shopify links stay disabled until set.");
}

/** GitHub Pages project sites live under /<repo>; CI sets NEXT_PUBLIC_BASE_PATH. Leave unset for Vercel / local. */
function basePathFromEnv(): string {
  const raw = process.env.NEXT_PUBLIC_BASE_PATH?.trim();
  if (!raw) return "";
  const withSlash = raw.startsWith("/") ? raw : `/${raw}`;
  return withSlash.replace(/\/$/, "") || "";
}

const nextConfig: NextConfig = {
  output: "export",
  basePath: basePathFromEnv() || undefined,
  env: {
    NEXT_PUBLIC_SHOPIFY_STORE_URL: storefrontUrl,
    NEXT_PUBLIC_BIRTH_REPORT_PRODUCT_HANDLE:
      process.env.NEXT_PUBLIC_BIRTH_REPORT_PRODUCT_HANDLE?.trim() || "fate-report-service",
    /** Full product URL from Shopify Admin “View” — fixes 404 if handle/locale differs from defaults */
    NEXT_PUBLIC_BIRTH_REPORT_SHOPIFY_URL: process.env.NEXT_PUBLIC_BIRTH_REPORT_SHOPIFY_URL?.trim() || "",
    /** e.g. en-us for some markets: path becomes /en-us/products/... */
    NEXT_PUBLIC_SHOPIFY_STORE_LOCALE_PREFIX: process.env.NEXT_PUBLIC_SHOPIFY_STORE_LOCALE_PREFIX?.trim() || "",
  },
};

export default nextConfig;
