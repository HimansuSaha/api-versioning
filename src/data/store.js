'use strict';

/**
 * src/data/store.js
 *
 * In-memory data store that simulates a production database.
 * Provides a consistent CRUD interface, pagination (offset & cursor),
 * and query helpers used by all service layers.
 *
 * In a real system this would be replaced by a database driver (Postgres,
 * MongoDB, etc.) – the service API remains identical.
 */

class MemoryStore {
  constructor() {
    this._db = {
      users:    new Map(),
      products: new Map(),
      orders:   new Map(),
      reviews:  new Map(),
      webhooks: new Map(),
    };

    // Track counters for human-readable IDs (order numbers, etc.)
    this._counters = { orders: 1000 };
  }

  // ── Internal helpers ────────────────────────────────────────

  _collection(name) {
    if (!this._db[name]) throw new Error(`Unknown collection: ${name}`);
    return this._db[name];
  }

  _applyFilter(items, filter = {}) {
    return items.filter(item =>
      Object.entries(filter).every(([key, val]) => {
        if (val === undefined || val === null) return true;
        // Dot-notation support: "pricing.currency"
        const actual = key.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), item);
        if (Array.isArray(val)) return val.includes(actual);
        return actual === val;
      })
    );
  }

  _applySort(items, sort = {}) {
    const entries = Object.entries(sort);
    if (!entries.length) return items;
    return [...items].sort((a, b) => {
      for (const [field, dir] of entries) {
        const av = field.split('.').reduce((o, k) => o?.[k], a);
        const bv = field.split('.').reduce((o, k) => o?.[k], b);
        if (av === bv) continue;
        if (av < bv) return dir === 'asc' ? -1 : 1;
        return dir === 'asc' ? 1 : -1;
      }
      return 0;
    });
  }

  // ── Core CRUD ────────────────────────────────────────────────

  create(collectionName, id, data) {
    const coll = this._collection(collectionName);
    if (coll.has(id)) throw Object.assign(new Error('Duplicate ID'), { code: 'DUPLICATE' });
    const record = { ...data, id };
    coll.set(id, record);
    return { ...record };
  }

  findById(collectionName, id) {
    const record = this._collection(collectionName).get(id);
    return record ? { ...record } : null;
  }

  update(collectionName, id, patch) {
    const coll = this._collection(collectionName);
    const existing = coll.get(id);
    if (!existing) return null;
    const updated = this._deepMerge(existing, { ...patch, id });
    coll.set(id, updated);
    return { ...updated };
  }

  replace(collectionName, id, data) {
    const coll = this._collection(collectionName);
    if (!coll.has(id)) return null;
    const record = { ...data, id };
    coll.set(id, record);
    return { ...record };
  }

  delete(collectionName, id) {
    return this._collection(collectionName).delete(id);
  }

  count(collectionName, filter = {}) {
    return this._applyFilter([...this._collection(collectionName).values()], filter).length;
  }

  // ── Query helpers ────────────────────────────────────────────

  findAll(collectionName, { filter = {}, sort = {}, projection } = {}) {
    let items = this._applyFilter(
      [...this._collection(collectionName).values()],
      filter
    );
    items = this._applySort(items, sort);
    if (projection) items = items.map(i => this._project(i, projection));
    return items.map(i => ({ ...i }));
  }

  findOne(collectionName, filter = {}) {
    const items = this._applyFilter(
      [...this._collection(collectionName).values()],
      filter
    );
    return items.length ? { ...items[0] } : null;
  }

  // Generic predicate-based query (for complex filters)
  query(collectionName, predicate, { sort = {} } = {}) {
    let items = [...this._collection(collectionName).values()].filter(predicate);
    items = this._applySort(items, sort);
    return items.map(i => ({ ...i }));
  }

  // ── Offset pagination ────────────────────────────────────────

  paginate(collectionName, { filter = {}, sort = {}, page = 1, limit = 20, projection } = {}) {
    const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
    const safePage  = Math.max(parseInt(page, 10)  || 1, 1);
    const offset    = (safePage - 1) * safeLimit;

    let items = this._applyFilter(
      [...this._collection(collectionName).values()], filter
    );
    items = this._applySort(items, sort);

    const total      = items.length;
    const totalPages = Math.ceil(total / safeLimit);
    const data       = items.slice(offset, offset + safeLimit);

    if (projection) data.forEach((_, i, a) => { a[i] = this._project(a[i], projection); });

    return {
      data: data.map(i => ({ ...i })),
      meta: {
        page:       safePage,
        limit:      safeLimit,
        total,
        totalPages,
        hasNext:    safePage < totalPages,
        hasPrev:    safePage > 1,
      },
    };
  }

  // ── Cursor pagination ────────────────────────────────────────

  cursorPaginate(collectionName, { filter = {}, sort = { createdAt: 'desc' }, cursor, limit = 20, projection } = {}) {
    const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);

    let items = this._applyFilter(
      [...this._collection(collectionName).values()], filter
    );
    items = this._applySort(items, sort);

    // Decode cursor (base64-encoded index)
    let startIndex = 0;
    if (cursor) {
      try {
        const decoded  = Buffer.from(cursor, 'base64').toString('utf8');
        const cursorId = JSON.parse(decoded).id;
        const idx      = items.findIndex(i => i.id === cursorId);
        if (idx !== -1) startIndex = idx + 1;
      } catch (_) { /* ignore invalid cursors */ }
    }

    const slice = items.slice(startIndex, startIndex + safeLimit);
    const hasMore = startIndex + safeLimit < items.length;

    const nextCursor = hasMore
      ? Buffer.from(JSON.stringify({ id: slice[slice.length - 1]?.id })).toString('base64')
      : null;

    if (projection) slice.forEach((_, i, a) => { a[i] = this._project(a[i], projection); });

    return {
      data: slice.map(i => ({ ...i })),
      meta: {
        limit: safeLimit,
        cursor: nextCursor,
        hasMore,
        total: items.length,
      },
    };
  }

  // ── Text search across string fields ────────────────────────

  search(collectionName, query, fields, options = {}) {
    const lq   = query.toLowerCase();
    const base = options.filter
      ? this._applyFilter([...this._collection(collectionName).values()], options.filter)
      : [...this._collection(collectionName).values()];

    const scored = base
      .map(item => {
        let score = 0;
        for (const field of fields) {
          const val = String(field.split('.').reduce((o, k) => o?.[k] ?? '', item)).toLowerCase();
          if (val.includes(lq)) score += field === fields[0] ? 2 : 1; // name gets higher weight
        }
        return { item, score };
      })
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score)
      .map(({ item }) => item);

    return scored.map(i => ({ ...i }));
  }

  // ── Utility ──────────────────────────────────────────────────

  nextCounter(name) {
    if (!(name in this._counters)) this._counters[name] = 1000;
    return ++this._counters[name];
  }

  _project(item, fields) {
    if (!fields || !fields.length) return item;
    const result = {};
    for (const f of fields) {
      if (f in item) result[f] = item[f];
    }
    // Always include id
    result.id = item.id;
    return result;
  }

  _deepMerge(target, source) {
    const result = { ...target };
    for (const key of Object.keys(source)) {
      if (
        source[key] !== null &&
        typeof source[key] === 'object' &&
        !Array.isArray(source[key]) &&
        typeof target[key] === 'object' &&
        !Array.isArray(target[key])
      ) {
        result[key] = this._deepMerge(target[key] || {}, source[key]);
      } else {
        result[key] = source[key];
      }
    }
    return result;
  }

  // ── Utility: clear a collection (useful in tests) ────────────

  clear(collectionName) {
    this._collection(collectionName).clear();
  }

  clearAll() {
    for (const coll of Object.values(this._db)) coll.clear();
    this._counters = { orders: 1000 };
  }
}

// Singleton store shared across the whole process
module.exports = new MemoryStore();
