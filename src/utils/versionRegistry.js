'use strict';

/**
 * src/utils/versionRegistry.js
 *
 * Central source of truth for API version lifecycle.
 * This is the FIRST place anyone should look when asking
 * "what is the current state of our API versioning?"
 *
 * ═══════════════════════════════════════════════════════════════
 *  VERSION LIFECYCLE STATES
 *
 *  ACTIVE      – Fully supported, encouraged for new integrations
 *  DEPRECATED  – Still works, but sunset date announced. Clients
 *                receive Deprecation + Sunset + Link headers.
 *  SUNSET      – Past the sunset date. Returns 410 Gone.
 *                (checked via isVersionAvailable())
 *
 *  Transition strategy:
 *    1. Announce deprecation in changelog + headers (+12 months notice)
 *    2. Reduce rate limits on deprecated version
 *    3. Send sunset date in Sunset header
 *    4. Return 410 after sunset date
 * ═══════════════════════════════════════════════════════════════
 */

const config = require('../config');

const registry = {
  v1: {
    version:         '1.0',
    status:          'deprecated',
    releaseDate:     '2023-01-01',
    deprecatedDate:  '2025-01-01',
    sunsetDate:      config.versioning.v1SunsetDate,
    description:     'Initial release. Basic REST CRUD, Basic Auth, no pagination.',
    breakingChanges: [],
    features: [
      'Basic product, order, user management',
      'HTTP Basic Authentication',
      'Simple JSON responses',
    ],
    removedIn: 'v3',
    migrationGuide: '/docs/migration/v1-to-v2',
  },

  v2: {
    version:        '2.0',
    status:         'active',
    releaseDate:    '2024-01-01',
    deprecatedDate: null,
    sunsetDate:     null,
    description:    'Current stable release. JWT auth, pagination, rich product models.',
    breakingChanges: [
      {
        change:      '`price` field renamed to `pricing` object',
        affected:    'GET /products, GET /products/:id',
        migration:   'Read pricing.base instead of price. A deprecated `price` field is still returned during transition.',
        introduced:  '2.0',
      },
      {
        change:      'Basic Auth removed (JWT required)',
        affected:    'All write endpoints',
        migration:   'Use POST /api/v2/auth/login to obtain a JWT token.',
        introduced:  '2.0',
      },
      {
        change:      'Error response format changed to RFC 7807',
        affected:    'All error responses',
        migration:   'Parse `detail` field instead of `message`. Check `status` number.',
        introduced:  '2.0',
      },
    ],
    features: [
      'JWT authentication with refresh',
      'Offset pagination (page/limit)',
      'RFC 7807 Problem Details errors',
      'Rich product model (variants, media, seo)',
      'Order fulfillment tracking',
      'Seller analytics dashboard',
      'Rate limiting headers',
    ],
  },

  v3: {
    version:        '3.0',
    status:         'active',
    releaseDate:    '2025-01-01',
    deprecatedDate: null,
    sunsetDate:     null,
    description:    'Latest. Cursor pagination, field selection, HATEOAS, bulk ops, webhooks.',
    breakingChanges: [
      {
        change:      'Deprecated `price` field REMOVED',
        affected:    'GET /products, GET /products/:id',
        migration:   'Use pricing.base. If you are still on v2 using the deprecated price field, migrate now.',
        introduced:  '3.0',
      },
      {
        change:      'Pagination changed from offset to cursor by default',
        affected:    'All list endpoints',
        migration:   'Store and pass the `meta.cursor` value to the next request for efficient pagination.',
        introduced:  '3.0',
      },
    ],
    features: [
      'Cursor-based pagination (efficient for large datasets)',
      'Field selection (?fields=id,name,pricing)',
      'HATEOAS _links in responses',
      'Bulk create/update/delete operations',
      'Webhook subscriptions',
      'Server-Sent Events for real-time updates',
      'JWT scopes (fine-grained authorization)',
    ],
  },
};

/**
 * Returns whether a given version should still serve requests.
 * After the sunset date, callers should return 410 Gone.
 */
function isVersionAvailable(version) {
  const entry = registry[version];
  if (!entry) return false;
  if (!entry.sunsetDate) return true;

  const sunset = new Date(entry.sunsetDate);
  return new Date() < sunset;
}

/**
 * Returns the registry entry for a version.
 */
function getVersionInfo(version) {
  return registry[version] || null;
}

/**
 * Returns all active (non-sunset) version keys.
 */
function getActiveVersions() {
  return Object.keys(registry).filter(isVersionAvailable);
}

module.exports = { registry, isVersionAvailable, getVersionInfo, getActiveVersions };
