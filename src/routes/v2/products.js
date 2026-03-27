'use strict';

/**
 * src/routes/v2/products.js
 *
 * Key backward compatibility demonstrations:
 *  - Response includes BOTH `pricing` (new) AND `price` (deprecated)
 *  - X-Deprecated-Fields header signals deprecated fields
 *  - PATCH (partial update) added in v2
 *  - Pagination added (page/limit)
 *  - Search endpoint added
 *  - Nested reviews endpoint added
 */

const express  = require('express');
const router   = express.Router();
const auth     = require('../../middleware/auth');
const { validate, createProduct, patchProduct } = require('../../validators/v2Schemas');
const productSvc  = require('../../services/productService');
const reviewSvc   = require('../../services/reviewService');
const transformer = require('../../transformers/productTransformer');
const { v2Success, v2List } = require('../../utils/response');
const { parseOffsetParams } = require('../../utils/pagination');

// Helper: add deprecation header for the `price` field returned in v2
function markPriceDeprecated(res) {
  res.setHeader('X-Deprecated-Fields', 'price');
  res.setHeader('X-Deprecated-Fields-Info', 'The `price` field is deprecated in v2. Use `pricing.base`. It will be removed in v3.');
}

/**
 * @swagger
 * /api/v2/products:
 *   get:
 *     tags: [Products]
 *     summary: "[v2] List products with pagination"
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *       - in: query
 *         name: q
 *         schema: { type: string }
 *         description: Full-text search
 *       - in: query
 *         name: category
 *         schema: { type: string }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [active, draft, archived] }
 *       - in: query
 *         name: sort
 *         schema: { type: string, example: "-createdAt" }
 */
router.get('/', async (req, res, next) => {
  try {
    const result = await productSvc.listProducts(req.query);
    markPriceDeprecated(res);
    return v2List(res, transformer.manyToV2(result.data), result.meta);
  } catch (err) { next(err); }
});

/**
 * @swagger
 * /api/v2/products/{id}:
 *   get:
 *     tags: [Products]
 *     summary: "[v2] Get product by ID"
 */
router.get('/:id', async (req, res, next) => {
  try {
    const product = await productSvc.getProductById(req.params.id);
    await productSvc.incrementViews(req.params.id);
    markPriceDeprecated(res);
    return v2Success(res, transformer.toV2(product));
  } catch (err) { next(err); }
});

// ── GET /api/v2/products/:id/reviews
router.get('/:id/reviews', async (req, res, next) => {
  try {
    const reviews = await reviewSvc.listReviews(req.params.id, req.query);
    return v2List(res, reviews, { total: reviews.length });
  } catch (err) { next(err); }
});

/**
 * @swagger
 * /api/v2/products:
 *   post:
 *     tags: [Products]
 *     summary: "[v2] Create product (JWT required)"
 *     security:
 *       - BearerAuth: []
 */
router.post('/', auth.seller, validate(createProduct), async (req, res, next) => {
  try {
    const product = await productSvc.createProduct(req.body, req.user.id);
    markPriceDeprecated(res);
    return v2Success(res, transformer.toV2(product), { status: 201 });
  } catch (err) { next(err); }
});

/**
 * @swagger
 * /api/v2/products/{id}:
 *   patch:
 *     tags: [Products]
 *     summary: "[v2] Partial update (NEW in v2 – v1 only had PUT)"
 *     security:
 *       - BearerAuth: []
 */
router.patch('/:id', auth.seller, validate(patchProduct), async (req, res, next) => {
  try {
    const product = await productSvc.patchProduct(req.params.id, req.body, req.user.id);
    markPriceDeprecated(res);
    return v2Success(res, transformer.toV2(product));
  } catch (err) { next(err); }
});

// PUT (full replace) – kept for clients migrating from v1
router.put('/:id', auth.seller, validate(createProduct), async (req, res, next) => {
  try {
    const product = await productSvc.replaceProduct(req.params.id, req.body, req.user.id);
    markPriceDeprecated(res);
    return v2Success(res, transformer.toV2(product));
  } catch (err) { next(err); }
});

router.delete('/:id', auth.seller, async (req, res, next) => {
  try {
    await productSvc.deleteProduct(req.params.id, req.user.id);
    return res.status(204).end();
  } catch (err) { next(err); }
});

module.exports = router;
