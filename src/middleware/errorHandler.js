'use strict';

/**
 * src/middleware/errorHandler.js
 *
 * Centralised error handling. Formats errors according to the version
 * of the API that was requested:
 *
 *  v1  – Simple envelope: { status: "error", message: "…" }
 *  v2  – RFC 7807 Problem Details: { type, title, status, detail, instance }
 *  v3  – Extended RFC 7807: adds errors[], requestId, timestamp
 *
 * ═══════════════════════════════════════════════════════════════
 *  BACKWARD COMPATIBILITY DEMO
 *  All three error formats for the same underlying error show how the
 *  error contract evolved without breaking existing clients.
 * ═══════════════════════════════════════════════════════════════
 */

const logger = require('../config/logger');

// ── Error format factories ──────────────────────────────────────

function v1Error(res, { status, message }) {
  return res.status(status).json({ status: 'error', message });
}

function v2Error(res, { status, type, title, detail, instance }) {
  return res.status(status).json({ type, title, status, detail, instance });
}

function v3Error(res, req, { status, type, title, detail, instance, errors }) {
  return res.status(status).json({
    type, title, status, detail, instance,
    errors:    errors || [],
    requestId: req?.id,
    timestamp: new Date().toISOString(),
  });
}

// ── 404 handler ─────────────────────────────────────────────────

function notFoundHandler(req, res) {
  const version = req.apiVersion;
  const message = `Route ${req.method} ${req.originalUrl} not found`;
  const type    = 'https://shopstream.example.com/errors/not-found';

  if (version === 'v1')
    return v1Error(res, { status: 404, message });

  if (version === 'v3')
    return v3Error(res, req, { status: 404, type, title: 'Not Found', detail: message, instance: req.originalUrl });

  // v2 default
  return v2Error(res, { status: 404, type, title: 'Not Found', detail: message, instance: req.originalUrl });
}

// ── Global error handler ─────────────────────────────────────────

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const version = req.apiVersion || 'v2';

  // Map common error codes to HTTP status
  const statusMap = {
    VALIDATION_ERROR:  400,
    UNAUTHORIZED:      401,
    FORBIDDEN:         403,
    NOT_FOUND:         404,
    CONFLICT:          409,
    DUPLICATE:         409,
    UNPROCESSABLE:     422,
    RATE_LIMITED:      429,
  };

  const status   = err.statusCode || err.status || statusMap[err.code] || 500;
  const isServer = status >= 500;

  if (isServer) {
    logger.error('Unhandled error', {
      err: err.message, stack: err.stack, path: req.path, method: req.method,
    });
  } else {
    logger.warn('Request error', { err: err.message, status, path: req.path });
  }

  // Don't leak internal error details in production
  const detail = isServer && process.env.NODE_ENV === 'production'
    ? 'An internal server error occurred.'
    : err.message || 'An unexpected error occurred.';

  const type  = `https://shopstream.example.com/errors/${err.code?.toLowerCase().replace(/_/g, '-') || 'internal-server-error'}`;
  const title = err.title || httpStatusTitle(status);

  if (version === 'v1') {
    return v1Error(res, { status, message: detail });
  }

  if (version === 'v3') {
    return v3Error(res, req, {
      status, type, title, detail,
      instance: req.originalUrl,
      errors:   err.errors || [],
    });
  }

  // v2
  return v2Error(res, { status, type, title, detail, instance: req.originalUrl });
}

function httpStatusTitle(status) {
  const titles = {
    400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden',
    404: 'Not Found',   409: 'Conflict',     422: 'Unprocessable Entity',
    429: 'Too Many Requests', 500: 'Internal Server Error',
  };
  return titles[status] || 'Error';
}

// ── App-error factory for use in route handlers ─────────────────

function AppError(message, { status = 400, code, errors, title } = {}) {
  const err = new Error(message);
  err.statusCode = status;
  err.code   = code;
  err.errors = errors || [];
  err.title  = title;
  return err;
}

module.exports = { notFoundHandler, errorHandler, AppError };
