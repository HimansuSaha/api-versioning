'use strict';

/**
 * src/routes/v1/index.js
 * v1 router – mounts all v1 sub-routes.
 * This version is DEPRECATED. Clients see Deprecation + Sunset headers.
 */

const express = require('express');
const router  = express.Router();
const createRateLimiter = require('../../middleware/rateLimiter');

router.use(createRateLimiter('v1'));

router.use('/products', require('./products'));
router.use('/orders',   require('./orders'));
router.use('/users',    require('./users'));
router.use('/reviews',  require('./reviews'));

// Version info endpoint
router.get('/', (_req, res) => {
  res.json({
    status:  'deprecated',
    version: '1.0',
    message: 'API v1 is deprecated. Please migrate to v3. See Sunset header for end-of-life date.',
    docs:    '/api-docs',
  });
});

module.exports = router;
