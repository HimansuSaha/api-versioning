'use strict';

const express  = require('express');
const router   = express.Router();
const auth     = require('../../middleware/auth');
const { validate, createReview } = require('../../validators/v2Schemas');
const reviewSvc = require('../../services/reviewService');
const { v2Success, v2List } = require('../../utils/response');

router.get('/', async (req, res, next) => {
  try {
    const reviews = await reviewSvc.listReviews(req.query.productId, req.query);
    return v2List(res, reviews, { total: reviews.length });
  } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const review = await reviewSvc.getReviewById(req.params.id);
    return v2Success(res, review);
  } catch (err) { next(err); }
});

router.post('/', auth.required, validate(createReview), async (req, res, next) => {
  try {
    const review = await reviewSvc.createReview(req.body, req.user.id);
    return v2Success(res, review, { status: 201 });
  } catch (err) { next(err); }
});

module.exports = router;
