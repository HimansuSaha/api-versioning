'use strict';

/**
 * src/services/productService.js
 *
 * Business logic for products. Version-agnostic – just works with
 * the internal data model. Transformers convert to versioned shapes.
 */

const { v4: uuidv4 }  = require('uuid');
const store  = require('../data/store');
const { AppError } = require('../middleware/errorHandler');
const { parseOffsetParams, parseCursorParams, parseSortParams } = require('../utils/pagination');

const SEARCH_FIELDS = ['name', 'description', 'shortDescription', 'tags'];
const SORT_WHITELIST = ['name', 'createdAt', 'updatedAt', 'pricing.base', 'ratings.average', 'views'];

function buildFilter(query) {
  const filter = {};
  if (query.status)     filter.status   = query.status;
  if (query.sellerId)   filter.sellerId = query.sellerId;
  if (query.featured === 'true')  filter.featured = true;
  if (query.category)   filter['category.name'] = query.category;
  return filter;
}

// ── List (offset) ────────────────────────────────────────────────

async function listProducts(query = {}) {
  const { page, limit } = parseOffsetParams(query);
  const sort   = parseSortParams(query, SORT_WHITELIST);
  const filter = buildFilter(query);

  if (query.q) {
    const results = store.search('products', query.q, SEARCH_FIELDS, { filter });
    const total   = results.length;
    const start   = (page - 1) * limit;
    const data    = results.slice(start, start + limit);
    return {
      data,
      meta: {
        page, limit, total,
        totalPages: Math.ceil(total / limit),
        hasNext:    page < Math.ceil(total / limit),
        hasPrev:    page > 1,
      },
    };
  }

  return store.paginate('products', { filter, sort, page, limit });
}

// ── List (cursor) ────────────────────────────────────────────────

async function listProductsCursor(query = {}) {
  const { limit, cursor } = parseCursorParams(query);
  const sort   = parseSortParams(query, SORT_WHITELIST);
  const filter = buildFilter(query);

  if (query.q) {
    const results = store.search('products', query.q, SEARCH_FIELDS, { filter });
    // Unpack cursor
    let start = 0;
    if (cursor) {
      try {
        const decoded = Buffer.from(cursor, 'base64').toString('utf8');
        const cursorId = JSON.parse(decoded).id;
        const idx = results.findIndex(r => r.id === cursorId);
        if (idx !== -1) start = idx + 1;
      } catch (_) { /* ignore */ }
    }
    const slice   = results.slice(start, start + limit);
    const hasMore = start + limit < results.length;
    const nextCursor = hasMore
      ? Buffer.from(JSON.stringify({ id: slice[slice.length - 1]?.id })).toString('base64')
      : null;
    return { data: slice, meta: { limit, cursor: nextCursor, hasMore, total: results.length } };
  }

  return store.cursorPaginate('products', { filter, sort, cursor, limit });
}

// ── Get one ──────────────────────────────────────────────────────

async function getProductById(id) {
  const product = store.findById('products', id);
  if (!product) throw AppError(`Product with id "${id}" not found.`, { status: 404, code: 'NOT_FOUND' });
  return product;
}

// ── Create ───────────────────────────────────────────────────────

async function createProduct(data, sellerId) {
  const id = uuidv4();
  const now = new Date().toISOString();

  // Normalise v1 body into internal model
  const product = normaliseToInternal(data, sellerId);
  product.id        = id;
  product.createdAt = now;
  product.updatedAt = now;
  product.ratings   = { average: 0, count: 0, distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } };
  product.views     = 0;

  return store.create('products', id, product);
}

// ── Update (full replace) ────────────────────────────────────────

async function replaceProduct(id, data, sellerId) {
  const existing = await getProductById(id);
  if (existing.sellerId !== sellerId) {
    throw AppError('You do not own this product.', { status: 403, code: 'FORBIDDEN' });
  }
  const product = normaliseToInternal(data, sellerId);
  product.updatedAt = new Date().toISOString();
  return store.replace('products', id, { ...existing, ...product });
}

// ── Patch (partial update) ───────────────────────────────────────

async function patchProduct(id, patch, sellerId) {
  const existing = await getProductById(id);
  if (existing.sellerId !== sellerId) {
    throw AppError('You do not own this product.', { status: 403, code: 'FORBIDDEN' });
  }
  const updated = { ...patch, updatedAt: new Date().toISOString() };
  return store.update('products', id, updated);
}

// ── Delete ───────────────────────────────────────────────────────

async function deleteProduct(id, sellerId) {
  const existing = await getProductById(id);
  if (existing.sellerId !== sellerId) {
    throw AppError('You do not own this product.', { status: 403, code: 'FORBIDDEN' });
  }
  store.delete('products', id);
}

// ── Bulk create ──────────────────────────────────────────────────

async function bulkCreateProducts(items, sellerId) {
  const now     = new Date().toISOString();
  const created = [];
  for (const item of items) {
    const id      = uuidv4();
    const product = normaliseToInternal(item, sellerId);
    product.id        = id;
    product.createdAt = now;
    product.updatedAt = now;
    product.ratings   = { average: 0, count: 0, distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } };
    product.views     = 0;
    created.push(store.create('products', id, product));
  }
  return created;
}

// ── Bulk delete ──────────────────────────────────────────────────

async function bulkDeleteProducts(ids, sellerId) {
  const results = { deleted: [], notFound: [], forbidden: [] };
  for (const id of ids) {
    const p = store.findById('products', id);
    if (!p)                    { results.notFound.push(id);   continue; }
    if (p.sellerId !== sellerId) { results.forbidden.push(id); continue; }
    store.delete('products', id);
    results.deleted.push(id);
  }
  return results;
}

// ── Increment view count ─────────────────────────────────────────

async function incrementViews(id) {
  const product = store.findById('products', id);
  if (product) store.update('products', id, { views: (product.views || 0) + 1 });
}

// ── Normalise v1/v2/v3 body → internal model ─────────────────────

function normaliseToInternal(data, sellerId) {
  // Accept either top-level `price` (v1 style) or `pricing` object (v2/v3)
  const pricing = data.pricing ?? {
    base:      data.price ?? 0,
    sale:      null,
    currency:  'USD',
    compareAt: null,
  };

  // Accept either `category` string (v1) or object (v2/v3)
  const category = typeof data.category === 'string'
    ? { id: data.category.toLowerCase().replace(/\s+/g, '_'), name: data.category, path: [data.category] }
    : data.category ?? { id: 'uncategorised', name: 'Uncategorised', path: [] };

  // Accept either `stock` (v1) or `inventory` object (v2/v3)
  const inventory = data.inventory ?? {
    sku:               data.sku ?? `SKU-${Date.now()}`,
    quantity:          data.stock ?? 0,
    warehouse:         'WH-DEFAULT',
    lowStockThreshold: 5,
    trackInventory:    true,
  };

  // Accept either `images` (v1 flat array) or `media` objects (v2/v3)
  const media = data.media ?? (data.images || []).map((url, i) => ({
    id:        uuidv4(),
    url,
    alt:       '',
    isPrimary: i === 0,
    type:      'image',
  }));

  return {
    sellerId,
    name:             data.name,
    slug:             data.slug ?? data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    description:      data.description ?? '',
    shortDescription: data.shortDescription ?? '',
    pricing,
    category,
    inventory,
    variants:    data.variants    ?? [],
    media,
    tags:        data.tags        ?? [],
    seo:         data.seo         ?? {},
    shipping:    data.shipping    ?? {},
    status:      data.status      ?? 'active',
    featured:    data.featured    ?? false,
  };
}

module.exports = {
  listProducts, listProductsCursor,
  getProductById,
  createProduct, replaceProduct, patchProduct, deleteProduct,
  bulkCreateProducts, bulkDeleteProducts,
  incrementViews,
};
