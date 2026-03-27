'use strict';

/**
 * src/middleware/deprecationNotice.js
 *
 * Automatically injects RFC 8594 Deprecation and Sunset headers for
 * deprecated API versions, plus Link headers pointing to migration guides.
 *
 * ═══════════════════════════════════════════════════════════════
 *  STANDARDS USED
 *  Deprecation header: draft-ietf-httpapi-deprecation-header
 *    Deprecation: true
 *    OR
 *    Deprecation: Sat, 01 Jan 2025 00:00:00 GMT  (when deprecation started)
 *
 *  Sunset header: RFC 8594
 *    Sunset: Sat, 01 Jan 2026 00:00:00 GMT
 *
 *  Link header: RFC 8288
 *    Link: <https://…/migration>; rel="deprecation"
 *         ,<https://…/v3>; rel="successor-version"
 * ═══════════════════════════════════════════════════════════════
 */

const config = require('../config');

const VERSION_NOTICES = {
  v1: {
    deprecationDate: 'Wed, 01 Jan 2025 00:00:00 GMT',
    sunsetDate:      config.versioning.v1SunsetDate,
    migrationUrl:    '/docs/migration/v1-to-v2',
    successorVersion: 'v3',
    message:         'API v1 is deprecated and will be removed on the sunset date. Please migrate to v3.',
  },
};

module.exports = function deprecationNotice(req, res, next) {
  const version = req.apiVersion;
  if (!version) return next();

  const notice = VERSION_NOTICES[version];
  if (!notice) return next();

  // RFC 8594 Sunset header
  res.setHeader('Sunset', notice.sunsetDate);

  // Draft deprecation header (date when deprecation was announced)
  res.setHeader('Deprecation', notice.deprecationDate);

  // RFC 8288 Link header – successor version + migration guide
  res.setHeader('Link', [
    `<${notice.migrationUrl}>; rel="deprecation"`,
    `</api/${notice.successorVersion}>; rel="successor-version"`,
  ].join(', '));

  // Human-readable warning (non-standard but widely used)
  res.setHeader('X-API-Deprecation-Warning', notice.message);

  next();
};
