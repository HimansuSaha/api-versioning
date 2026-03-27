'use strict';

/**
 * src/app.js
 *
 * Express application factory.
 * Separated from server.js so tests can import the app without binding a port.
 */

const express        = require('express');
const path           = require('path');
const helmet         = require('helmet');
const cors           = require('cors');
const compression    = require('compression');
const morgan         = require('morgan');
const swaggerUi      = require('swagger-ui-express');
const swaggerSpec    = require('./config/swagger');
const config         = require('./config');
const logger         = require('./config/logger');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const versionDetector  = require('./middleware/versionDetector');
const deprecationNotice = require('./middleware/deprecationNotice');
const createRateLimiter = require('./middleware/rateLimiter');
const routes           = require('./routes');

const app = express();

// ── Security headers ────────────────────────────────────────────
app.use(helmet());

// ── CORS ────────────────────────────────────────────────────────
app.use(cors({
  origin: config.cors.origins.includes('*') ? '*' : config.cors.origins,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type', 'Authorization',
    'API-Version', 'Accept', 'X-Request-ID',
  ],
  exposedHeaders: [
    'X-RateLimit-Limit', 'X-RateLimit-Remaining', 'X-RateLimit-Reset',
    'Deprecation', 'Sunset', 'Link',
    'X-API-Version', 'X-Pagination-Total',
  ],
}));

// ── Request parsing & compression ───────────────────────────────
app.use(compression());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// ── HTTP request logging ────────────────────────────────────────
if (config.env !== 'test') {
  app.use(morgan('combined', {
    stream: { write: (msg) => logger.http(msg.trim()) },
  }));
}

// ── Attach request metadata ─────────────────────────────────────
app.use((req, _res, next) => {
  req.id = require('crypto').randomBytes(8).toString('hex');
  req.startedAt = Date.now();
  next();
});

// ── Version detection (URL / header / query-param) ─────────────
app.use(versionDetector);

// ── Deprecation + Sunset response headers ──────────────────────
app.use(deprecationNotice);

// ── Global rate limiter (per version limits applied in routes) ──
app.use('/api/', createRateLimiter('global'));

// ── Static dashboard frontend ───────────────────────────────────
app.use('/dashboard', express.static(path.join(__dirname, '../public/dashboard')));

app.get('/', (_req, res) => {
  res.redirect('/dashboard');
});

// ── Swagger UI ──────────────────────────────────────────────────
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'ShopStream API Docs',
  swaggerOptions: { persistAuthorization: true },
}));

// Serve raw OpenAPI spec as JSON
app.get('/api-docs.json', (_req, res) => res.json(swaggerSpec));

// ── Application routes ──────────────────────────────────────────
app.use(routes);

// ── 404 handler ─────────────────────────────────────────────────
app.use(notFoundHandler);

// ── Global error handler ────────────────────────────────────────
app.use(errorHandler);

module.exports = app;
