'use strict';

const { v4: uuidv4 }  = require('uuid');
const store  = require('../data/store');
const { AppError } = require('../middleware/errorHandler');

async function listReviews(productId, query = {}) {
  const filter = { productId, status: 'published' };
  return store.findAll('reviews', { filter, sort: { createdAt: 'desc' } });
}

async function getReviewById(id) {
  const review = store.findById('reviews', id);
  if (!review) throw AppError(`Review "${id}" not found.`, { status: 404, code: 'NOT_FOUND' });
  return review;
}

async function createReview(data, userId) {
  const product = store.findById('products', data.productId);
  if (!product) throw AppError(`Product "${data.productId}" not found.`, { status: 404, code: 'NOT_FOUND' });

  // Verify purchase if orderId provided
  let verified = false;
  if (data.orderId) {
    const order = store.findById('orders', data.orderId);
    if (order && order.buyerId === userId && order.lineItems?.some(li => li.productId === data.productId)) {
      verified = true;
    }
  }

  const id  = uuidv4();
  const now = new Date().toISOString();
  const review = {
    id, productId: data.productId, userId,
    orderId:        data.orderId ?? null,
    rating:         data.rating,
    title:          data.title,
    body:           data.body,
    media:          [],
    helpful:        { count: 0, voters: [] },
    verified,
    sellerResponse: null,
    status:         'published',
    createdAt:      now, updatedAt: now,
  };

  store.create('reviews', id, review);

  // Update product ratings
  const allReviews = store.findAll('reviews', { filter: { productId: data.productId, status: 'published' } });
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let total = 0;
  for (const r of allReviews) {
    total += r.rating;
    distribution[r.rating] = (distribution[r.rating] || 0) + 1;
  }
  store.update('products', data.productId, {
    ratings: { average: parseFloat((total / allReviews.length).toFixed(2)), count: allReviews.length, distribution },
  });

  return review;
}

module.exports = { listReviews, getReviewById, createReview };
