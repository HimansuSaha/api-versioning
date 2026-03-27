'use strict';

const express  = require('express');
const router   = express.Router();
const auth     = require('../../middleware/auth');
const analyticsSvc = require('../../services/analyticsService');
const { v2Success } = require('../../utils/response');

/**
 * @swagger
 * /api/v2/analytics/dashboard:
 *   get:
 *     tags: [Analytics]
 *     summary: "[v2] Seller analytics dashboard (NEW in v2)"
 *     security:
 *       - BearerAuth: []
 */
router.get('/dashboard', auth.seller, async (req, res, next) => {
  try {
    const dashboard = await analyticsSvc.getSellerDashboard(req.user.id);
    return v2Success(res, dashboard);
  } catch (err) { next(err); }
});

module.exports = router;
