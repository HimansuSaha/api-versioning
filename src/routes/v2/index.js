'use strict';

/**
 * src/routes/v2/index.js – v2 router (stable)
 */

const express = require('express');
const router  = express.Router();
const createRateLimiter = require('../../middleware/rateLimiter');

router.use(createRateLimiter('v2'));

router.use('/auth',      require('./auth'));
router.use('/products',  require('./products'));
router.use('/orders',    require('./orders'));
router.use('/users',     require('./users'));
router.use('/reviews',   require('./reviews'));
router.use('/analytics', require('./analytics'));

router.get('/', (_req, res) => {
  res.json({
    status:  'active',
    version: '2.0',
    message: 'API v2 is the current stable release. v3 is available with cursor pagination, field selection, and HATEOAS.',
    docs:    '/api-docs',
  });
});

module.exports = router;
