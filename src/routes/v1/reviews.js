'use strict';

const express  = require('express');
const router   = express.Router();
const auth     = require('../../middleware/auth');
const { validate, createReview } = require('../../validators/v1Schemas');
const reviewSvc = require('../../services/reviewService');
const { v1Success, v1List } = require('../../utils/response');

// ── GET /api/v1/reviews?productId=xxx
router.get('/', async (req, res, next) => {
  try {
    const reviews = await reviewSvc.listReviews(req.query.productId, req.query);
    return v1List(res, reviews.map(r => ({
      id: r.id, productId: r.productId, rating: r.rating,
      title: r.title, body: r.body, verified: r.verified, createdAt: r.createdAt,
    })));
  } catch (err) { next(err); }
});

// ── POST /api/v1/reviews
router.post('/', auth.required, validate(createReview), async (req, res, next) => {
  try {
    const review = await reviewSvc.createReview({ ...req.body, productId: req.query.productId }, req.user.id);
    return v1Success(res, review, { status: 201, message: 'Review submitted.' });
  } catch (err) { next(err); }
});

module.exports = router;
