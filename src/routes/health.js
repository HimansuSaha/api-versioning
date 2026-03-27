'use strict';

/**
 * @swagger
 * /health:
 *   get:
 *     tags: [Health]
 *     summary: API health check
 *     description: Returns the current health status, uptime, and version info.
 *     responses:
 *       200:
 *         description: Service is healthy
 */

const express = require('express');
const router  = express.Router();
const { registry, getActiveVersions } = require('../utils/versionRegistry');

const startedAt = Date.now();

router.get('/', (_req, res) => {
  res.json({
    status:   'ok',
    service:  'ShopStream API',
    uptime:   Math.floor((Date.now() - startedAt) / 1000),
    versions: Object.fromEntries(
      Object.entries(registry).map(([k, v]) => [k, { status: v.status, sunset: v.sunsetDate ?? null }])
    ),
    activeVersions: getActiveVersions(),
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
