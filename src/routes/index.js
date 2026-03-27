'use strict';

/**
 * src/routes/index.js – Route aggregator
 * Mounts all versioned route trees and the health endpoint.
 */

const express = require('express');
const router  = express.Router();

const docs   = require('./docs');
const health = require('./health');
const v1     = require('./v1');
const v2     = require('./v2');
const v3     = require('./v3');

router.use('/docs', docs);
// Health check (version-independent)
router.use('/health', health);

// Versioned API trees
router.use('/api/v1', v1);
router.use('/api/v2', v2);
router.use('/api/v3', v3);

module.exports = router;
