/**
 * Full storefront URL for a product handle (homepage / Shop tab / paywall).
 * Uses NEXT_PUBLIC_SHOPIFY_STORE_LOCALE_PREFIX when set (Shopify Markets), e.g. `en-us`
 * → `https://shop.com/en-us/products/handle`.
 */
export function shopifyStorefrontProductUrl(handle: string): string | undefined {
  const base = (process.env.NEXT_PUBLIC_SHOPIFY_STORE_URL || "").replace(/\/$/, "");
  const h = handle.trim();
  if (!base || !h) return undefined;
  const locale = (process.env.NEXT_PUBLIC_SHOPIFY_STORE_LOCALE_PREFIX || "").replace(/^\/+|\/+$/g, "");
  const path = locale ? `/${locale}/products/${encodeURIComponent(h)}` : `/products/${encodeURIComponent(h)}`;
  return `${base}${path}`;
}
