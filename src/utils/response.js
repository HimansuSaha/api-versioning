'use strict';

/**
 * src/utils/response.js
 *
 * Versioned response formatters.
 * Every route handler should use these instead of calling res.json() directly.
 * This ensures consistent envelope structures across all versions.
 *
 * ╔══════════════╦════════════════════════════════════════════════╗
 * ║  Version     ║  Response Shape                                ║
 * ╠══════════════╬════════════════════════════════════════════════╣
 * ║  v1          ║  { status:"success", data, message }          ║
 * ║  v2          ║  { data, meta: { pagination? } }              ║
 * ║  v3          ║  { data, meta: { ..., requestId }, _links }   ║
 * ╚══════════════╩════════════════════════════════════════════════╝
 */

// ── v1 envelope ──────────────────────────────────────────────────

function v1Success(res, data, { message = 'Success', status = 200 } = {}) {
  return res.status(status).json({ status: 'success', data, message });
}

function v1List(res, items) {
  return res.status(200).json({ status: 'success', data: items, count: items.length });
}

// ── v2 envelope ──────────────────────────────────────────────────

function v2Success(res, data, { status = 200, meta = {} } = {}) {
  return res.status(status).json({ data, meta });
}

function v2List(res, data, pagination) {
  return res.status(200).json({
    data,
    meta: { pagination },
  });
}

// ── v3 envelope ──────────────────────────────────────────────────

function v3Success(res, req, data, { status = 200, meta = {}, links = {} } = {}) {
  return res.status(status).json({
    data,
    meta: {
      requestId: req?.id,
      timestamp: new Date().toISOString(),
      version:   '3.0',
      ...meta,
    },
    _links: links,
  });
}

function v3List(res, req, data, cursor, { links = {}, resourcePath = '' } = {}) {
  return res.status(200).json({
    data,
    meta: {
      requestId: req?.id,
      timestamp: new Date().toISOString(),
      version:   '3.0',
      ...cursor,
    },
    _links: {
      self: { href: req?.originalUrl || resourcePath },
      ...(cursor?.cursor ? { next: { href: `${resourcePath}?cursor=${cursor.cursor}` } } : {}),
      ...links,
    },
  });
}

// ── Dispatcher – pick formatter by version ───────────────────────

function send(version, res, req, data, options = {}) {
  switch (version) {
    case 'v1': return v1Success(res, data, options);
    case 'v3': return v3Success(res, req, data, options);
    default:   return v2Success(res, data, options);   // v2 is the safe default
  }
}

function sendList(version, res, req, data, paginationOrCursor = {}, options = {}) {
  switch (version) {
    case 'v1': return v1List(res, data);
    case 'v3': return v3List(res, req, data, paginationOrCursor, options);
    default:   return v2List(res, data, paginationOrCursor);
  }
}

module.exports = {
  v1Success, v1List,
  v2Success, v2List,
  v3Success, v3List,
  send, sendList,
};
