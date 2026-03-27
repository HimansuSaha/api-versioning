'use strict';

/**
 * src/middleware/auth.js
 *
 * Authentication middleware supporting two schemes:
 *   • Basic Auth  – v1 endpoints (username:password, base64-encoded)
 *   • Bearer JWT  – v2+ endpoints (JSON Web Token)
 *
 * Usage:
 *   router.post('/products', auth.required, handler);
 *   router.post('/products', auth.seller,   handler);   // requires seller/admin role
 *   router.post('/products', auth.admin,    handler);   // admin only
 *
 * ═══════════════════════════════════════════════════════════════
 *  SECURITY NOTES
 *  - JWT secret is loaded from config (env var), never hardcoded.
 *  - Basic auth is only allowed on v1 endpoints (legacy compat).
 *  - Token expiry is validated by jsonwebtoken automatically.
 *  - Role checks happen server-side, never trust client-provided roles.
 * ═══════════════════════════════════════════════════════════════
 */

const jwt    = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const config = require('../config');
const store  = require('../data/store');

// ── Shared error response factory ──────────────────────────────

function authError(res, detail, status = 401) {
  if (status === 401) res.setHeader('WWW-Authenticate', 'Bearer realm="shopstream"');
  return res.status(status).json({
    type:   `https://shopstream.example.com/errors/${status === 401 ? 'unauthorized' : 'forbidden'}`,
    title:  status === 401 ? 'Unauthorized' : 'Forbidden',
    status,
    detail,
  });
}

// ── Token generation (used by auth routes) ──────────────────────

function generateToken(user) {
  const payload = {
    sub:      user.id,
    email:    user.email,
    username: user.username,
    role:     user.role,
    // v3-style scopes derived from role
    scopes:   rolesToScopes(user.role),
  };
  return jwt.sign(payload, config.jwt.secret, { expiresIn: config.jwt.expiresIn });
}

function rolesToScopes(role) {
  const base = ['products:read', 'orders:read:own', 'profile:read:own'];
  const sellerExtra = ['products:write:own', 'orders:read:own', 'analytics:read:own'];
  const adminExtra  = ['products:write', 'orders:write', 'users:write', 'analytics:read', 'admin'];
  switch (role) {
    case 'seller': return [...base, ...sellerExtra];
    case 'admin':  return [...base, ...sellerExtra, ...adminExtra];
    default:       return base;
  }
}

// ── JWT middleware ───────────────────────────────────────────────

async function verifyJwt(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;

  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, config.jwt.secret);
    const user    = store.findById('users', payload.sub);
    if (!user) return null;
    // Attach minimal, safe user object (no password hash)
    return {
      id:       user.id,
      email:    user.email,
      username: user.username,
      role:     user.role,
      scopes:   payload.scopes || rolesToScopes(user.role),
    };
  } catch (_) {
    return null;
  }
}

// ── Basic-auth middleware (v1 only) ──────────────────────────────

async function verifyBasic(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Basic ')) return null;

  try {
    const decoded  = Buffer.from(header.slice(6), 'base64').toString('utf8');
    const colonIdx = decoded.indexOf(':');
    if (colonIdx === -1) return null;
    const username = decoded.slice(0, colonIdx);
    const password = decoded.slice(colonIdx + 1);

    const user = store.findOne('users', { username }) ||
                 store.findOne('users', { email: username });
    if (!user) return null;

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return null;

    return {
      id:       user.id,
      email:    user.email,
      username: user.username,
      role:     user.role,
      scopes:   rolesToScopes(user.role),
    };
  } catch (_) {
    return null;
  }
}

// ── Middleware factory ───────────────────────────────────────────

/** Requires authentication (JWT for v2/v3, Basic or JWT for v1). */
const required = async (req, res, next) => {
  const version = req.apiVersion;

  let user = await verifyJwt(req);

  // Allow Basic Auth on v1 for backward compatibility
  if (!user && version === 'v1') {
    user = await verifyBasic(req);
  }

  if (!user) return authError(res, 'A valid authentication token is required.');

  req.user = user;
  next();
};

/** Optional auth – attaches user if token present, continues either way. */
const optional = async (req, res, next) => {
  const user = await verifyJwt(req) ||
               (req.apiVersion === 'v1' ? await verifyBasic(req) : null);
  if (user) req.user = user;
  next();
};

/** Requires seller or admin role. */
const seller = async (req, res, next) => {
  await required(req, res, async () => {
    if (!['seller', 'admin'].includes(req.user.role)) {
      return authError(res, 'Only sellers and admins can perform this action.', 403);
    }
    next();
  });
};

/** Requires admin role. */
const admin = async (req, res, next) => {
  await required(req, res, async () => {
    if (req.user.role !== 'admin') {
      return authError(res, 'Admin access required.', 403);
    }
    next();
  });
};

/** Requires a specific scope (v3). */
const scope = (requiredScope) => async (req, res, next) => {
  await required(req, res, async () => {
    if (!req.user.scopes?.includes(requiredScope) && !req.user.scopes?.includes('admin')) {
      return authError(res, `Required scope: ${requiredScope}`, 403);
    }
    next();
  });
};

module.exports = { required, optional, seller, admin, scope, generateToken, verifyJwt };
