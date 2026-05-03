/**
 * Shared Shopify Admin auth + store host (used by shopify:list, shopify:sync-homepage, etc.).
 * Auto-publish uses GraphQL `publishablePublish` — custom apps may need scope `write_publications`.
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { URLSearchParams } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function loadEnvLocal() {
  const envPath = path.join(__dirname, "..", ".env.local");
  if (!fs.existsSync(envPath)) return;
  let text = fs.readFileSync(envPath, "utf8");
  text = text.replace(/^\uFEFF/, "");
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim().replace(/^\uFEFF/, "");
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    val = val.replace(/[\u200b-\u200d\ufeff]/g, "").trim();
    if (key) process.env[key] = val;
  }
}

loadEnvLocal();

export function normalizeStoreHost() {
  const rawDomain = process.env.SHOPIFY_STORE_DOMAIN?.trim();
  const rawShop = process.env.SHOPIFY_SHOP?.trim();
  if (rawDomain) {
    const adminStore = rawDomain.match(/admin\.shopify\.com\/store\/([^/?#]+)/i);
    if (adminStore) return `${adminStore[1]}.myshopify.com`;
    let d = rawDomain.replace(/^https?:\/\//i, "").replace(/\/.*$/, "");
    if (!d.includes(".")) d = `${d}.myshopify.com`;
    return d;
  }
  if (rawShop) {
    const s = rawShop.replace(/\.myshopify\.com$/i, "").replace(/^https?:\/\//i, "");
    return `${s}.myshopify.com`;
  }
  return "";
}

export const storeHost = normalizeStoreHost();
export const version = (process.env.SHOPIFY_ADMIN_API_VERSION || "2025-01").trim();
export const staticToken = process.env.SHOPIFY_ADMIN_API_ACCESS_TOKEN?.trim();
const clientId = process.env.SHOPIFY_CLIENT_ID?.trim();
const clientSecret = process.env.SHOPIFY_CLIENT_SECRET?.trim();

let cachedToken = null;
let cachedExpiry = 0;

export async function getAccessToken() {
  if (staticToken) return staticToken;

  if (!clientId || !clientSecret) {
    console.error(
      "Missing credentials. Use either:\n" +
        "  SHOPIFY_STORE_DOMAIN + SHOPIFY_ADMIN_API_ACCESS_TOKEN (shpat_… legacy), or\n" +
        "  SHOPIFY_STORE_DOMAIN (or SHOPIFY_SHOP) + SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET (Dev Dashboard).\n" +
        "Docs: https://shopify.dev/docs/apps/build/dev-dashboard/get-api-access-tokens",
    );
    process.exit(1);
  }

  if (!storeHost) {
    console.error("Set SHOPIFY_STORE_DOMAIN (e.g. reverent-2858.myshopify.com) or SHOPIFY_SHOP=reverent-2858.");
    process.exit(1);
  }

  if (cachedToken && Date.now() < cachedExpiry - 60_000) return cachedToken;

  const tokenUrl = `https://${storeHost}/admin/oauth/access_token`;
  const res = await fetch(tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });

  const rawText = await res.text();
  let body = {};
  try {
    body = rawText ? JSON.parse(rawText) : {};
  } catch {
    body = { _nonJson: rawText.slice(0, 800) };
  }
  if (!res.ok) {
    const htmlTitle = rawText.match(/<title>\s*([^<]+?)\s*<\/title>/i)?.[1]?.replace(/\s+/g, " ")?.trim();
    console.error("Token request failed:", res.status, htmlTitle || JSON.stringify(body, null, 2));
    if (htmlTitle?.includes("invalid_request")) {
      console.error(
        "\nClient secret / Client ID mismatch or invalid. Re-copy from Dev Dashboard → Settings.\n",
      );
    }
    if (htmlTitle?.includes("app_not_installed")) {
      console.error("\nApp not installed on " + storeHost + ". Install from Dev Dashboard first.\n");
    }
    if (body.error_description?.includes("shop_not_permitted") || body.error?.includes?.("shop_not_permitted")) {
      console.error("\nshop_not_permitted: app and store must be in the same Dev Dashboard org.\n");
    }
    process.exit(1);
  }

  const { access_token, expires_in } = body;
  if (!access_token) {
    console.error("No access_token in response:", JSON.stringify(body, null, 2));
    process.exit(1);
  }
  cachedToken = access_token;
  cachedExpiry = Date.now() + (expires_in ?? 86399) * 1000;
  return cachedToken;
}

export const graphqlUrl = storeHost ? `https://${storeHost}/admin/api/${version}/graphql.json` : "";
export const restBase = storeHost ? `https://${storeHost}/admin/api/${version}` : "";

if (!storeHost) {
  console.error("Set SHOPIFY_STORE_DOMAIN (e.g. reverent-2858.myshopify.com) or SHOPIFY_SHOP=reverent-2858");
  process.exit(1);
}
