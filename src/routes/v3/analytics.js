'use strict';

const express  = require('express');
const router   = express.Router();
const auth     = require('../../middleware/auth');
const analyticsSvc = require('../../services/analyticsService');
const { v3Success } = require('../../utils/response');

router.get('/dashboard', auth.scope('analytics:read:own'), async (req, res, next) => {
  try {
    const dashboard = await analyticsSvc.getSellerDashboard(req.user.id);
    return v3Success(res, req, dashboard, {
      links: {
        products: { href: '/api/v3/products?sellerId=' + req.user.id },
        orders:   { href: '/api/v3/orders' },
      },
    });
  } catch (err) { next(err); }
});

module.exports = router;
