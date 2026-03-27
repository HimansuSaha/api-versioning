'use strict';

/**
 * src/routes/v3/index.js – v3 router (latest)
 */

const express = require('express');
const router  = express.Router();
const createRateLimiter = require('../../middleware/rateLimiter');

router.use(createRateLimiter('v3'));

router.use('/auth',      require('./auth'));
router.use('/products',  require('./products'));
router.use('/orders',    require('./orders'));
router.use('/users',     require('./users'));
router.use('/reviews',   require('./reviews'));
router.use('/analytics', require('./analytics'));
router.use('/webhooks',  require('./webhooks'));

router.get('/', (_req, res) => {
  res.json({
    status:  'active',
    version: '3.0',
    message: 'API v3 is the latest release. Cursor pagination, field selection, HATEOAS, bulk operations, and webhooks are available.',
    docs:    '/api-docs',
  });
});

module.exports = router;
