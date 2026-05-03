/**
 * Create or update the four homepage products in Shopify (Admin REST API).
 * - Rich HTML description (story, highlights, materials, care, shipping).
 * - Optional compare-at price.
 * - Product images from SHOPIFY_PUBLIC_SITE_URL + paths in JSON (Shopify fetches URLs).
 *
 * Env (see shopify-env.mjs): SHOPIFY_STORE_DOMAIN + token, and for images:
 *   SHOPIFY_PUBLIC_SITE_URL=https://your-production-site.com
 *
 * Run: npm run shopify:sync-homepage
 *
 * Physical + digital catalog: homepage-shop-products.json + shopify-digital-products.json
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { getAccessToken, graphqlUrl, restBase, storeHost, version, staticToken } from "./shopify-env.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const productsPath = path.join(__dirname, "..", "data", "homepage-shop-products.json");
const digitalPath = path.join(__dirname, "..", "data", "shopify-digital-products.json");
const publicDir = path.join(__dirname, "..", "public");
const physicalItems = JSON.parse(fs.readFileSync(productsPath, "utf8"));
const digitalItems = fs.existsSync(digitalPath) ? JSON.parse(fs.readFileSync(digitalPath, "utf8")) : [];
const items = [...physicalItems, ...digitalItems];
const imageBase = (process.env.SHOPIFY_PUBLIC_SITE_URL || "").replace(/\/$/, "");

function localImageExists(rel) {
  if (!rel || typeof rel !== "string") return false;
  const clean = rel.replace(/^\//, "");
  return fs.existsSync(path.join(publicDir, clean));
}

async function rest(token, method, pathname, body) {
  const url = `${restBase}${pathname}`;
  const res = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": token,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { _raw: text.slice(0, 600) };
  }
  return { ok: res.ok, status: res.status, json };
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildBodyHtml(item) {
  const hook = item.hook ? `<p class="lead"><strong>${escapeHtml(item.hook)}</strong></p>` : "";
  const headline = item.headline ? `<h2>${escapeHtml(item.headline)}</h2>` : "";
  const story = item.story ? `<p>${escapeHtml(item.story)}</p>` : "";
  const highlights =
    Array.isArray(item.highlights) && item.highlights.length
      ? `<h3>Why people choose this</h3><ul>${item.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}</ul>`
      : "";
  const materials = item.materials ? `<h3>Materials &amp; craft</h3><p>${escapeHtml(item.materials)}</p>` : "";
  const dimensions = item.dimensions ? `<h3>Size notes</h3><p>${escapeHtml(item.dimensions)}</p>` : "";
  const packaging = item.packaging ? `<h3>Packaging</h3><p>${escapeHtml(item.packaging)}</p>` : "";
  const care = item.care ? `<h3>Care</h3><p>${escapeHtml(item.care)}</p>` : "";
  const shipping = item.shipping ? `<h3>Shipping</h3><p>${escapeHtml(item.shipping)}</p>` : "";
  const tag = item.tag ? `<p><span class="tag">${escapeHtml(item.tag)}</span></p>` : "";
  const seoNote =
    item.seoDescription ?
      `<p><small><em>${escapeHtml(item.seoDescription)}</em></small></p>`
    : "";

  return [
    tag,
    hook,
    headline,
    story,
    highlights,
    materials,
    dimensions,
    packaging,
    care,
    shipping,
    seoNote,
    `<p><small>REVERENT · Yewen Oriental — curated spiritual lifestyle. Questions? Message us from your order confirmation email.</small></p>`,
  ]
    .filter(Boolean)
    .join("\n");
}

function imagePayloads(item) {
  if (!imageBase || !item.image) return [];
  const base = `${imageBase}${item.image}`;
  const alt = item.name;
  const extras = Array.isArray(item.gallery) ? item.gallery : [];
  const out = [{ src: base, alt }];
  for (const rel of extras) {
    if (typeof rel === "string" && rel && rel !== item.image) {
      out.push({ src: `${imageBase}${rel}`, alt: `${item.name} — detail` });
    }
  }
  return out;
}

let cachedPublicationId = null;

async function graphqlAdmin(token, query, variables = {}) {
  const res = await fetch(graphqlUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": token,
    },
    body: JSON.stringify({ query, variables }),
  });
  const text = await res.text();
  let json = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    console.warn("GraphQL non-JSON:", text.slice(0, 240));
    return { ok: false };
  }
  if (json.errors?.length) {
    console.warn("GraphQL:", json.errors.map((e) => e.message).join("; "));
    return { ok: false };
  }
  return { ok: true, data: json.data };
}

async function resolveOnlineStorePublicationId(token) {
  if (cachedPublicationId) return cachedPublicationId;
  const q = `query PublicationsList { publications(first: 25) { nodes { id name } } }`;
  const r = await graphqlAdmin(token, q);
  if (!r.ok) return null;
  const nodes = r.data?.publications?.nodes ?? [];
  const hit =
    nodes.find((n) => n.name === "Online Store") ||
    nodes.find((n) => /online\s*store/i.test(String(n.name || ""))) ||
    nodes[0];
  cachedPublicationId = hit?.id ?? null;
  if (!cachedPublicationId) console.warn("Could not resolve a publication id (Online Store).");
  return cachedPublicationId;
}

async function publishProductToOnlineStore(token, numericProductId) {
  const publicationId = await resolveOnlineStorePublicationId(token);
  if (!publicationId) return;
  const id = `gid://shopify/Product/${numericProductId}`;
  const mutation = `
    mutation PublishablePublish($id: ID!, $input: [PublicationInput!]!) {
      publishablePublish(id: $id, input: $input) {
        userErrors { field message }
      }
    }
  `;
  const r = await graphqlAdmin(token, mutation, { id, input: [{ publicationId }] });
  if (!r.ok) {
    console.warn(
      "  (Optional) Publish skipped — add GraphQL scope write_publications to your Admin app, or click “Publish” in Shopify Admin → product.",
    );
    return;
  }
  const errs = r.data?.publishablePublish?.userErrors ?? [];
  if (errs.length) {
    console.warn("  publishablePublish:", errs.map((e) => e.message).join("; "));
  } else {
    console.log(`  Published to Online Store: product id ${numericProductId}`);
  }
}

const token = await getAccessToken();

for (const item of items) {
  if (!localImageExists(item.image)) {
    console.warn(`Missing file in /public (add before sync): ${item.image}`);
  }
  if (Array.isArray(item.gallery)) {
    for (const g of item.gallery) {
      if (!localImageExists(g)) console.warn(`Missing gallery file: ${g}`);
    }
  }
}

for (let i = 0; i < items.length; i++) {
  const item = items[i];
  const handle = item.handle;
  const list = await rest(token, "GET", `/products.json?handle=${encodeURIComponent(handle)}`, null);
  if (!list.ok) {
    console.error("List by handle failed:", handle, list.status, JSON.stringify(list.json));
    process.exit(1);
  }

  const existingProduct = list.json.products?.[0];
  const vendor = item.vendor || "REVERENT";
  const productType = item.productType || "Spiritual goods";
  const tags = item.shopifyTags || "homepage, reverent";
  const bodyHtml = buildBodyHtml(item);
  const images = imagePayloads(item);
  const sku = item.sku ?? `RV-HP-${String(i + 1).padStart(2, "0")}`;
  const compareAt = item.compareAtPrice ? String(item.compareAtPrice) : null;

  if (existingProduct) {
    const vid = existingProduct.variants?.[0]?.id;
    if (!vid) {
      console.error("No variant id for", handle);
      process.exit(1);
    }
    const variantPatch = { id: vid, price: item.priceAmount, sku };
    if (compareAt) variantPatch.compare_at_price = compareAt;
    if (item.requiresShipping === false) variantPatch.requires_shipping = false;
    const updatePayload = {
      product: {
        id: existingProduct.id,
        title: item.name,
        body_html: bodyHtml,
        vendor,
        product_type: productType,
        tags,
        status: "active",
        published_scope: "global",
        variants: [variantPatch],
      },
    };
    const updated = await rest(token, "PUT", `/products/${existingProduct.id}.json`, updatePayload);
    if (!updated.ok || updated.json.errors) {
      console.error("Update failed:", item.name, updated.status, JSON.stringify(updated.json, null, 2));
      process.exit(1);
    }
    console.log(`Updated: ${item.name}  handle=${handle}  id=${existingProduct.id}`);
    await publishProductToOnlineStore(token, existingProduct.id);

    const imgList = await rest(token, "GET", `/products/${existingProduct.id}/images.json`, null);
    const have = imgList.ok ? imgList.json.images?.length ?? 0 : 0;
    if (have === 0 && images.length) {
      for (const img of images) {
        const add = await rest(token, "POST", `/products/${existingProduct.id}/images.json`, { image: img });
        if (!add.ok) console.warn("  image warn:", img.src, add.status, JSON.stringify(add.json).slice(0, 200));
      }
    }
    continue;
  }

  const variantCreate = { price: item.priceAmount, sku };
  if (compareAt) variantCreate.compare_at_price = compareAt;
  if (item.requiresShipping === false) variantCreate.requires_shipping = false;

  const createPayload = {
    product: {
      title: item.name,
      body_html: bodyHtml,
      vendor,
      product_type: productType,
      handle,
      tags,
      status: "active",
      published_scope: "global",
      variants: [variantCreate],
      ...(images.length ? { images } : {}),
    },
  };

  const created = await rest(token, "POST", "/products.json", createPayload);
  if (!created.ok || created.json.errors) {
    console.error("Create failed:", item.name, created.status, JSON.stringify(created.json, null, 2));
    process.exit(1);
  }
  const p = created.json.product;
  if (!p?.id) {
    console.error("Unexpected response:", JSON.stringify(created.json, null, 2));
    process.exit(1);
  }
  console.log(`Created: ${p.title}  /products/${p.handle}  id=${p.id}`);
  await publishProductToOnlineStore(token, p.id);
}

const authMode = staticToken ? "shpat" : "client_credentials";
console.log(`\nDone. Shop: ${storeHost}  API: ${version}  Auth: ${authMode}`);
const reportItem = digitalItems.find((d) => /birth|fate|report/i.test(String(d.handle || "")));
if (reportItem?.handle) {
  console.log(`\nFate / birth report storefront URL (verify in browser):`);
  console.log(`  https://${storeHost}/products/${reportItem.handle}`);
  console.log(
    "If you still see 404: (1) Re-run this script after your Admin app has GraphQL scope write_publications, or (2) Shopify Admin → Products → open item → Sales channels → enable Online Store → Save, or (3) copy “View online store” URL into NEXT_PUBLIC_BIRTH_REPORT_SHOPIFY_URL and rebuild the site.",
  );
}
if (!imageBase) {
  console.log(
    "\nTip: Set SHOPIFY_PUBLIC_SITE_URL to your live HTTPS origin so Shopify can pull /shop-0*.png from your site.",
  );
  console.log("     Upload the same files to /public on that host, then re-run to attach images.");
}
