'use strict';

/**
 * src/utils/pagination.js
 *
 * Pagination utilities for all three versions.
 * Demonstrates two approaches:
 *   • Offset pagination (v2) – simple page/limit, absolute positioning
 *   • Cursor pagination (v3) – stable, efficient for large/live datasets
 *
 * ═══════════════════════════════════════════════════════════════
 *  WHY CURSOR PAGINATION FOR v3?
 *  Offset pagination (LIMIT x OFFSET y in SQL) is O(n) – the database
 *  must scan and discard `offset` rows. At page 500 with 20 items/page,
 *  that is 10,000 discarded rows per query.
 *  Cursor pagination stores a pointer to the last seen record and
 *  fetches only from that point: O(1) index scan every time.
 * ═══════════════════════════════════════════════════════════════
 */

/**
 * Parse offset pagination query params with safe defaults.
 */
function parseOffsetParams(query, { defaultLimit = 20, maxLimit = 100 } = {}) {
  const page  = Math.max(1, parseInt(query.page,  10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit };
}

/**
 * Parse cursor pagination query params.
 */
function parseCursorParams(query, { defaultLimit = 20, maxLimit = 100 } = {}) {
  const limit  = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  const cursor = query.cursor || null;
  return { limit, cursor };
}

/**
 * Parse field selection: ?fields=id,name,pricing.base
 * Returns null if no fields param provided (return all fields).
 */
function parseFieldSelection(query) {
  if (!query.fields) return null;
  return query.fields.split(',').map(f => f.trim()).filter(Boolean);
}

/**
 * Parse sort params: ?sort=price&order=asc  OR  ?sort=-price (prefix with - for desc)
 */
function parseSortParams(query, allowedFields = []) {
  const sort = {};
  const rawSort = query.sort;
  if (!rawSort) return sort;

  const fields = rawSort.split(',');
  for (const field of fields) {
    const descending = field.startsWith('-');
    const name = descending ? field.slice(1) : field;
    if (allowedFields.length && !allowedFields.includes(name)) continue;
    sort[name] = descending ? 'desc' : 'asc';
  }
  return sort;
}

/**
 * Build pagination links for offset pagination (v2).
 */
function buildOffsetLinks(baseUrl, { page, totalPages }) {
  const links = { self: `${baseUrl}?page=${page}` };
  if (page > 1)          links.prev = `${baseUrl}?page=${page - 1}`;
  if (page < totalPages) links.next = `${baseUrl}?page=${page + 1}`;
  links.first = `${baseUrl}?page=1`;
  links.last  = `${baseUrl}?page=${totalPages}`;
  return links;
}

module.exports = {
  parseOffsetParams,
  parseCursorParams,
  parseFieldSelection,
  parseSortParams,
  buildOffsetLinks,
};
