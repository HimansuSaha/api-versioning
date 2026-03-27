'use strict';

/**
 * src/transformers/productTransformer.js
 *
 * ════════════════════════════════════════════════════════════════
 *  THE BACKWARD COMPATIBILITY ADAPTER PATTERN
 * ════════════════════════════════════════════════════════════════
 *
 * Internal data model (source of truth):
 *   product.pricing = { base, sale, currency, compareAt }
 *
 * v1 clients expect:
 *   product.price = 29.99           ← simple number
 *   product.category = "Electronics" ← string (not object)
 *   product.stock = 100             ← top-level field
 *   product.images = ["url1"]       ← flat images array
 *
 * v2 clients expect:
 *   product.pricing = { base, sale, currency, ... }
 *   product.category = { id, name, path }
 *   product.inventory = { sku, quantity, inStock }
 *   product.media = [{ url, alt, isPrimary, type }]
 *   product.price (DEPRECATED – still returned during transition)
 *      └ accompanied by: X-Deprecated-Fields: price
 *
 * v3 clients expect:
 *   Same as v2 PLUS:
 *   product.variants = [{ id, name, attributes, ... }]
 *   product.seo, product.shipping
 *   product.ratings.distribution (full breakdown)
 *   product.seller (embedded seller summary)
 *   product._links (HATEOAS)
 *   product.price REMOVED (no grace period in v3)
 *
 * ════════════════════════════════════════════════════════════════
 *  KEY BACKWARD COMPAT LESSONS ILLUSTRATED
 *
 *  1. The internal model owns the "true" shape (pricing object).
 *  2. Transformers project the internal model to the versioned shape.
 *  3. Deprecated fields are STILL returned in the version that
 *     introduced the change (v2) but removed in the next (v3).
 *  4. Response headers communicate deprecation; clients can read them.
 * ════════════════════════════════════════════════════════════════
 */

const store = require('../data/store');

// ── v1 projection ─────────────────────────────────────────────────
// Shape matches the API's original contract from day one.
// Clients built against v1 depend on these exact field names.

function toV1(product) {
  return {
    id:          product.id,
    name:        product.name,
    description: product.description,
    // ★ BACKWARD COMPAT: Internal model uses `pricing.base`, v1 uses `price`
    price:       product.pricing?.sale ?? product.pricing?.base ?? 0,
    // ★ BACKWARD COMPAT: Internal model uses category object, v1 uses string
    category:    product.category?.name ?? product.category ?? 'Uncategorised',
    // ★ BACKWARD COMPAT: Internal model uses inventory.quantity, v1 uses stock
    stock:       product.inventory?.quantity ?? 0,
    // ★ BACKWARD COMPAT: Internal model uses media[], v1 uses images[] of strings
    images:      (product.media || []).map(m => m.url),
    sellerId:    product.sellerId,
    status:      product.status,
    createdAt:   product.createdAt,
  };
}

// ── v2 projection ─────────────────────────────────────────────────
// v2 introduces the richer model. The deprecated `price` field is
// STILL returned to give v2 clients a grace period to migrate.
// Routes that call this should also set X-Deprecated-Fields header.

function toV2(product) {
  const base = {
    id:               product.id,
    name:             product.name,
    slug:             product.slug,
    description:      product.description,
    shortDescription: product.shortDescription,
    // ★ New in v2: pricing object
    pricing: {
      base:       product.pricing?.base,
      sale:       product.pricing?.sale ?? null,
      currency:   product.pricing?.currency ?? 'USD',
      compareAt:  product.pricing?.compareAt ?? null,
    },
    // ★ DEPRECATED field still returned for transition (will be removed in v3)
    // Clients on v2 should migrate to pricing.base immediately.
    price: product.pricing?.sale ?? product.pricing?.base ?? 0,

    // ★ New in v2: rich category object
    category: {
      id:   product.category?.id ?? null,
      name: product.category?.name ?? 'Uncategorised',
      path: product.category?.path ?? [],
    },
    // ★ New in v2: inventory object
    inventory: {
      sku:      product.inventory?.sku ?? null,
      quantity: product.inventory?.quantity ?? 0,
      inStock:  (product.inventory?.quantity ?? 0) > 0,
    },
    // ★ New in v2: rich media array
    media: (product.media || []).map(m => ({
      url:       m.url,
      alt:       m.alt ?? '',
      isPrimary: m.isPrimary ?? false,
      type:      m.type ?? 'image',
    })),
    tags:     product.tags    || [],
    ratings: {
      average: product.ratings?.average ?? 0,
      count:   product.ratings?.count   ?? 0,
    },
    sellerId:  product.sellerId,
    status:    product.status,
    featured:  product.featured ?? false,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
  };

  return base;
}

// ── v3 projection ─────────────────────────────────────────────────
// v3 removes the deprecated `price` field and adds variants,
// full ratings distribution, seller embed, SEO, shipping, and HATEOAS.

function toV3(product, { fields, req } = {}) {
  const seller = product.sellerId ? store.findById('users', product.sellerId) : null;

  const full = {
    id:               product.id,
    name:             product.name,
    slug:             product.slug,
    description:      product.description,
    shortDescription: product.shortDescription,
    pricing: {
      base:               product.pricing?.base,
      sale:               product.pricing?.sale ?? null,
      currency:           product.pricing?.currency ?? 'USD',
      compareAt:          product.pricing?.compareAt ?? null,
      // ★ New in v3: computed discount percentage
      discountPercentage: product.pricing?.sale && product.pricing?.base
        ? Math.round(((product.pricing.base - product.pricing.sale) / product.pricing.base) * 100)
        : null,
    },
    // NOTE: `price` field is GONE in v3. Clients using v2's deprecated `price`
    // field must migrate to `pricing.base` before upgrading to v3.
    category: {
      id:   product.category?.id,
      name: product.category?.name,
      path: product.category?.path ?? [],
    },
    inventory: {
      sku:              product.inventory?.sku,
      quantity:         product.inventory?.quantity ?? 0,
      inStock:          (product.inventory?.quantity ?? 0) > 0,
      lowStock:         (product.inventory?.quantity ?? 0) <= (product.inventory?.lowStockThreshold ?? 5),
      trackInventory:   product.inventory?.trackInventory ?? false,
    },
    // ★ New in v3: variants
    variants: (product.variants || []).map(v => ({
      id:         v.id,
      name:       v.name,
      sku:        v.sku,
      price:      v.price,
      inventory:  v.inventory,
      attributes: v.attributes || {},
      inStock:    (v.inventory ?? 0) > 0,
    })),
    media: (product.media || []).map(m => ({
      id:        m.id,
      url:       m.url,
      alt:       m.alt ?? '',
      isPrimary: m.isPrimary ?? false,
      type:      m.type ?? 'image',
    })),
    tags: product.tags || [],
    // ★ New in v3: SEO metadata
    seo: {
      title:       product.seo?.title ?? product.name,
      description: product.seo?.description ?? product.shortDescription ?? '',
      keywords:    product.seo?.keywords ?? [],
    },
    // ★ New in v3: shipping info
    shipping: {
      weight:       product.shipping?.weight ?? 0,
      dimensions:   product.shipping?.dimensions ?? {},
      freeShipping: product.shipping?.freeShipping ?? false,
      estimatedDays: product.shipping?.estimatedDays ?? 5,
    },
    // ★ New in v3: full ratings distribution
    ratings: {
      average:      product.ratings?.average ?? 0,
      count:        product.ratings?.count   ?? 0,
      distribution: product.ratings?.distribution ?? { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    },
    // ★ New in v3: embedded seller summary
    seller: seller ? {
      id:       seller.id,
      shopName: seller.seller?.shopName ?? seller.username,
      rating:   seller.seller?.rating   ?? 0,
    } : { id: product.sellerId },
    status:    product.status,
    featured:  product.featured ?? false,
    views:     product.views    ?? 0,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
    // ★ New in v3: HATEOAS links
    _links: {
      self:    { href: `/api/v3/products/${product.id}` },
      seller:  { href: `/api/v3/users/${product.sellerId}` },
      reviews: { href: `/api/v3/products/${product.id}/reviews` },
    },
  };

  // Apply field selection if requested
  if (fields && fields.length > 0) {
    return applyFieldSelection(full, fields);
  }

  return full;
}

// ── Field selection helper ────────────────────────────────────────

function applyFieldSelection(obj, fields) {
  const result = { id: obj.id }; // id is always included
  for (const field of fields) {
    if (field.includes('.')) {
      // Nested field: "pricing.base" → { pricing: { base: ... } }
      const [parent, child] = field.split('.', 2);
      if (obj[parent] !== undefined && obj[parent] !== null) {
        result[parent] = result[parent] || {};
        if (typeof obj[parent] === 'object' && !Array.isArray(obj[parent])) {
          result[parent][child] = obj[parent][child];
        }
      }
    } else if (field in obj) {
      result[field] = obj[field];
    }
  }
  return result;
}

// ── Batch transforms ──────────────────────────────────────────────

function manyToV1(products) { return products.map(toV1); }
function manyToV2(products) { return products.map(toV2); }
function manyToV3(products, opts = {}) { return products.map(p => toV3(p, opts)); }

module.exports = { toV1, toV2, toV3, manyToV1, manyToV2, manyToV3, applyFieldSelection };
