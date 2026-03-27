'use strict';

const express = require('express');
const router  = express.Router();
const { registry } = require('../utils/versionRegistry');

router.get('/migration/v1-to-v2', (_req, res) => {
  res.json({
    title: 'Migration Guide: v1 to v2',
    summary: 'v2 introduces JWT authentication, pagination, richer product and order models, and RFC 7807 error responses.',
    changes: [
      {
        area: 'Authentication',
        before: 'HTTP Basic Authentication',
        after: 'Bearer JWT obtained from POST /api/v2/auth/login',
      },
      {
        area: 'Products',
        before: 'price, stock, category string, images[]',
        after: 'pricing object, inventory object, category object, media[]',
      },
      {
        area: 'Errors',
        before: '{ status: "error", message: "..." }',
        after: '{ type, title, status, detail, instance }',
      },
      {
        area: 'Pagination',
        before: 'Not available',
        after: 'page + limit query parameters on list endpoints',
      },
    ],
    nextRecommendedStep: 'Move to v3 after clients stop reading the deprecated `price` field.',
    versions: registry,
  });
});

router.get('/versioning', (_req, res) => {
  res.json({
    title: 'API Versioning Overview',
    strategies: ['URL Path', 'Header', 'Accept Media Type', 'Query Parameter'],
    versions: registry,
  });
});

module.exports = router;
