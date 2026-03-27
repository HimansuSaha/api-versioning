'use strict';

/**
 * server.js – ShopStream API entry point
 *
 * Boots Express, wires all middleware/routes, and starts the HTTP server.
 * Exported as a function so test suites can spin up isolated instances.
 */

const http = require('http');
const app  = require('./src/app');
const config = require('./src/config');
const logger = require('./src/config/logger');
const { seedDatabase } = require('./src/data/seed');

async function startServer() {
  // ── Seed in-memory store with demo data ─────────────────────
  await seedDatabase();

  const server = http.createServer(app);

  server.listen(config.port, config.host, () => {
    logger.info(`
╔══════════════════════════════════════════════════════════════╗
║           ShopStream API  –  v3.0 (Latest)                  ║
╠══════════════════════════════════════════════════════════════╣
║  ENV  : ${config.env.padEnd(52)}║
║  HOST : http://${(config.host + ':' + config.port).padEnd(45)}║
╠══════════════════════════════════════════════════════════════╣
║  Endpoints                                                   ║
║    v1 (deprecated)  →  /api/v1                               ║
║    v2 (stable)      →  /api/v2                               ║
║    v3 (latest)      →  /api/v3                               ║
║  Swagger UI         →  /api-docs                             ║
║  Health             →  /health                               ║
╚══════════════════════════════════════════════════════════════╝`);
  });

  // ── Graceful shutdown ────────────────────────────────────────
  const shutdown = (signal) => {
    logger.warn(`${signal} received – shutting down gracefully`);
    server.close(() => {
      logger.info('HTTP server closed');
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000); // force after 10 s
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT',  () => shutdown('SIGINT'));

  process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled Promise Rejection', { reason });
  });

  process.on('uncaughtException', (err) => {
    logger.error('Uncaught Exception', { err });
    process.exit(1);
  });

  return server;
}

// Only auto-start when run directly (not required by tests)
if (require.main === module) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

module.exports = { startServer };
