/**
 * List products via Shopify Admin GraphQL.
 *
 * Auth (use ONE of):
 *  A) Legacy: SHOPIFY_STORE_DOMAIN + SHOPIFY_ADMIN_API_ACCESS_TOKEN (shpat_…)
 *  B) Dev Dashboard: SHOPIFY_STORE_DOMAIN + SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET
 *
 * Run: npm run shopify:list
 */

import { getAccessToken, graphqlUrl, storeHost, version, staticToken } from "./shopify-env.mjs";

const query = `#graphql
  query ProductsSmokeTest {
    products(first: 8, sortKey: CREATED_AT, reverse: true) {
      edges {
        node {
          id
          title
          status
          handle
        }
      }
    }
  }
`;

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

if (!res.ok) {
  console.error("HTTP", res.status, res.statusText);
  console.error(JSON.stringify(json, null, 2));
  process.exit(1);
}

if (json.errors?.length) {
  console.error("GraphQL errors:", JSON.stringify(json.errors, null, 2));
  process.exit(1);
}

const edges = json.data?.products?.edges ?? [];
const authMode = staticToken ? "static Admin token" : "Dev Dashboard client_credentials";
console.log(`Shop: ${storeHost}  API: ${version}  Auth: ${authMode}  Products: ${edges.length}\n`);
for (const { node } of edges) {
  console.log(`- [${node.status}] ${node.title}`);
  console.log(`  /products/${node.handle}`);
}

if (edges.length === 0) {
  console.log("\n(No products yet — add some in Admin → Products.)");
}
