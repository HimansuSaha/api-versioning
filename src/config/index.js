'use strict';

/**
 * src/config/index.js
 *
 * Centralised, validated configuration sourced exclusively from env vars.
 * NEVER hard-code secrets here – use process.env.
 */

// Load .env only in non-production environments (dev/test)
if (process.env.NODE_ENV !== 'production') {
  try {
    require('fs').accessSync(require('path').join(__dirname, '../../.env'));
    // Simple .env loader (avoid extra deps – parse manually)
    const fs   = require('fs');
    const path = require('path');
    const envPath = path.join(__dirname, '../../.env');
    const lines = fs.readFileSync(envPath, 'utf8').split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const idx = trimmed.indexOf('=');
      if (idx === -1) continue;
      const key = trimmed.slice(0, idx).trim();
      const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
      if (!process.env[key]) process.env[key] = val;
    }
  } catch (_) {
    // .env file is optional – fall through to defaults
  }
}

const config = {
  env:  process.env.NODE_ENV  || 'development',
  port: parseInt(process.env.PORT || '3000', 10),
  host: process.env.HOST || 'localhost',

  jwt: {
    // Fail fast in production if the secret is missing.
    // In non-production, generate an ephemeral secret so nothing sensitive
    // needs to live in source control.
    secret: (() => {
      const s = process.env.JWT_SECRET;
      if (!s) {
        if (process.env.NODE_ENV === 'production') {
          throw new Error('JWT_SECRET must be set to a secure random value in production');
        }
        return require('crypto').randomBytes(64).toString('hex');
      }
      return s;
    })(),
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },

  rateLimit: {
    windowMs:  parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10),
    maxV1:     parseInt(process.env.RATE_LIMIT_MAX_V1    || '100',    10),
    maxV2:     parseInt(process.env.RATE_LIMIT_MAX_V2    || '500',    10),
    maxV3:     parseInt(process.env.RATE_LIMIT_MAX_V3    || '1000',   10),
  },

  cors: {
    origins: (process.env.CORS_ORIGINS || '*').split(',').map(s => s.trim()),
  },

  versioning: {
    v1SunsetDate:      process.env.V1_SUNSET_DATE      || 'Fri, 01 Jan 2027 00:00:00 GMT',
    v2DeprecatedDate:  process.env.V2_DEPRECATED_DATE  || 'Mon, 01 Jun 2026 00:00:00 GMT',
    supported:   ['v1', 'v2', 'v3'],
    deprecated:  ['v1'],
    current:     'v3',
  },

  logging: {
    level: process.env.LOG_LEVEL || 'debug',
  },

  seed: {},
};

module.exports = config;
