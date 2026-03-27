'use strict';

/**
 * src/middleware/rateLimiter.js
 *
 * Per-version rate limiting using express-rate-limit.
 *
 * ═══════════════════════════════════════════════════════════════
 *  STRATEGY
 *  v1 (deprecated) – tightest limits to discourage usage
 *  v2 (stable)     – standard production limits
 *  v3 (latest)     – highest limits to encourage migration
 *  global          – applied before routing as a DoS first-line defence
 * ═══════════════════════════════════════════════════════════════
 */

const rateLimit = require('express-rate-limit');
const config    = require('../config');

const { windowMs, maxV1, maxV2, maxV3 } = config.rateLimit;

const limitsByVersion = {
  v1:     maxV1,
  v2:     maxV2,
  v3:     maxV3,
  global: maxV3 * 2,
};

const standardHeaders = true;   // Return X-RateLimit-* headers
const legacyHeaders   = false;  // Disable deprecated X-RateLimit-* legacy

function createRateLimiter(version) {
  const max = limitsByVersion[version] || limitsByVersion.global;

  return rateLimit({
    windowMs,
    max,
    standardHeaders,
    legacyHeaders,

    keyGenerator: (req) => {
      // Authenticated users get per-user limits; anonymous users per-IP
      return req.user?.id || req.ip;
    },

    handler: (req, res) => {
      res.status(429).json({
        type:     'https://shopstream.example.com/errors/rate-limit-exceeded',
        title:    'Too Many Requests',
        status:   429,
        detail:   `Rate limit exceeded for API ${version}. Max ${max} requests per ${windowMs / 60000} minutes.`,
        retryAfter: Math.ceil(windowMs / 1000),
      });
    },

    skip: () => config.env === 'test', // Disable in test runs
  });
}

module.exports = createRateLimiter;
