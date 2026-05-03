/**
 * Read the 8 newest products from Shopify Admin, pick the first 4, and write
 * data/homepage-shop-products.json for the homepage + Shop tab.
 *
 * Images use Shopify CDN URLs (see publicAssetPath — absolute URLs pass through).
 *
 * Run: npm run shopify:pull-homepage
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { getAccessToken, graphqlUrl, storeHost } from "./shopify-env.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.join(__dirname, "..", "data", "homepage-shop-products.json");

const query = `#graphql
  query PullHomepageProducts {
    products(first: 8, sortKey: CREATED_AT, reverse: true) {
      edges {
        node {
          title
          handle
          tags
          productType
          featuredImage { url }
          priceRangeV2 {
            minVariantPrice { amount currencyCode }
          }
        }
      }
    }
  }
`;

function formatPrice(amountStr, currencyCode) {
  const n = Number(amountStr);
  if (!Number.isFinite(n)) return amountStr;
  if (currencyCode === "USD") return `$${n % 1 === 0 ? String(Math.round(n)) : n.toFixed(2)}`;
  return new Intl.NumberFormat("en-US", { style: "currency", currency: currencyCode || "USD" }).format(n);
}

function hookFromTags(tags, title) {
  if (tags?.length >= 2) return capitalizeWords(tags[1]);
  if (tags?.length === 1) return capitalizeWords(tags[0]);
  return title.length > 72 ? `${title.slice(0, 69)}…` : title;
}

function capitalizeWords(s) {
  return String(s)
    .split(/\s+/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : ""))
    .join(" ");
}

const token = await getAccessToken();
const res = await fetch(graphqlUrl, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "X-Shopify-Access-Token": token,
  },
  body: JSON.stringify({ query }),
});

const json = await res.json().catch(() => ({}));
if (!res.ok || json.errors?.length) {
  console.error(JSON.stringify(json, null, 2));
  process.exit(1);
}

const edges = json.data?.products?.edges ?? [];
const nodes = edges.map((e) => e.node).slice(0, 4);

if (nodes.length === 0) {
  console.error("No products in store.");
  process.exit(1);
}

const rows = nodes.map((node) => {
  const { amount, currencyCode } = node.priceRangeV2?.minVariantPrice ?? { amount: "0", currencyCode: "USD" };
  const tags = node.tags ?? [];
  const imageUrl = node.featuredImage?.url || "/daoist-master.svg";
  const tagLabel = tags[0] ? capitalizeWords(tags[0]) : node.productType || "Shop";
  const hook = hookFromTags(tags, node.title);
  const priceStr = formatPrice(amount, currencyCode);
  const priceAmount = Number(amount).toFixed(2);

  return {
    name: node.title,
    price: priceStr,
    priceAmount,
    tag: tagLabel,
    hook,
    image: imageUrl,
    handle: node.handle,
    vendor: "REVERENT",
    productType: node.productType || "Spiritual goods",
    shopifyTags: ["REVERENT", "homepage", ...tags].slice(0, 15).join(", "),
  };
});

fs.writeFileSync(outPath, `${JSON.stringify(rows, null, 2)}\n`, "utf8");
console.log(`Wrote ${rows.length} products to ${path.relative(process.cwd(), outPath)}`);
console.log(`Shop: ${storeHost}`);
for (const r of rows) {
  console.log(`  - ${r.name} (${r.price}) → /products/${r.handle}`);
}
