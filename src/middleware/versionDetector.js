'use strict';

/**
 * src/middleware/versionDetector.js
 *
 * Detects the requested API version from three sources (in priority order):
 *   1. URL path segment  – /api/v2/products
 *   2. Request header    – API-Version: 2  OR  Accept: application/vnd.shopstream.v2+json
 *   3. Query parameter   – ?api-version=2
 *
 * Sets req.apiVersion (e.g. "v2") so downstream middleware and routes can use it.
 *
 * ═══════════════════════════════════════════════════════════════
 *  WHY MULTIPLE STRATEGIES?
 *  Different clients have different needs:
 *   - URL path:  Browser-friendly, cacheable, easiest to debug
 *   - Header:    Keeps URLs clean; common in enterprise APIs
 *   - Query:     Quick testing in browser/curl without headers
 * ═══════════════════════════════════════════════════════════════
 */

const config = require('../config');

const SUPPORTED    = config.versioning.supported;   // ['v1','v2','v3']
const CONTENT_TYPE_RE = /application\/vnd\.shopstream\.(v\d+)\+json/i;

module.exports = function versionDetector(req, res, next) {
  let version = null;

  // ── 1. URL path (highest priority) ──────────────────────────
  const pathMatch = req.path.match(/^\/api\/(v\d+)\//i);
  if (pathMatch) {
    version = pathMatch[1].toLowerCase();
  }

  // ── 2. Request headers ───────────────────────────────────────
  if (!version) {
    const headerVersion = req.headers['api-version'];
    if (headerVersion) {
      version = headerVersion.startsWith('v') ? headerVersion.toLowerCase() : `v${headerVersion}`;
    }
  }

  if (!version) {
    const accept = req.headers['accept'] || '';
    const match  = accept.match(CONTENT_TYPE_RE);
    if (match) version = match[1].toLowerCase();
  }

  // ── 3. Query parameter (lowest priority) ─────────────────────
  if (!version) {
    const qv = req.query['api-version'] || req.query['version'];
    if (qv) {
      version = qv.startsWith('v') ? qv.toLowerCase() : `v${qv}`;
    }
  }

  // ── Validate & attach ─────────────────────────────────────────
  if (version && !SUPPORTED.includes(version)) {
    return res.status(400).json({
      type:   'https://shopstream.example.com/errors/unsupported-version',
      title:  'Unsupported API Version',
      status: 400,
      detail: `Version "${version}" is not supported. Supported versions: ${SUPPORTED.join(', ')}.`,
    });
  }

  req.apiVersion = version || null;

  // Expose detected version in response headers for transparency
  if (version) res.setHeader('X-API-Version', version);

  next();
};
