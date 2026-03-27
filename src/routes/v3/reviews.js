'use strict';

const express  = require('express');
const router   = express.Router();
const auth     = require('../../middleware/auth');
const { validate, createReview } = require('../../validators/v2Schemas');
const reviewSvc = require('../../services/reviewService');
const { v3Success, v3List } = require('../../utils/response');

router.get('/', async (req, res, next) => {
  try {
    const reviews = await reviewSvc.listReviews(req.query.productId, req.query);
    return v3List(res, req, reviews, { total: reviews.length }, { resourcePath: '/api/v3/reviews' });
  } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const review = await reviewSvc.getReviewById(req.params.id);
    return v3Success(res, req, review);
  } catch (err) { next(err); }
});

router.post('/', auth.required, validate(createReview), async (req, res, next) => {
  try {
    const review = await reviewSvc.createReview(req.body, req.user.id);
    return v3Success(res, req, review, { status: 201 });
  } catch (err) { next(err); }
});

module.exports = router;
