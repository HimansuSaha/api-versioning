'use strict';

/**
 * @swagger
 * tags:
 *   - name: Products
 *     description: v1 Product endpoints (deprecated)
 *
 * /api/v1/products:
 *   get:
 *     tags: [Products]
 *     summary: "[v1] List all products (no pagination)"
 *     description: |
 *       **DEPRECATED** – Returns every product in a single array.
 *       Use /api/v2/products for pagination support.
 *     responses:
 *       200:
 *         description: Array of products in v1 shape
 *   post:
 *     tags: [Products]
 *     summary: "[v1] Create a product"
 *     security:
 *       - BasicAuth: []
 */

const express  = require('express');
const router   = express.Router();
const auth     = require('../../middleware/auth');
const { validate, createProduct, updateProduct } = require('../../validators/v1Schemas');
const productSvc  = require('../../services/productService');
const transformer = require('../../transformers/productTransformer');
const { v1Success, v1List } = require('../../utils/response');
const { AppError } = require('../../middleware/errorHandler');

// ── GET /api/v1/products  (no pagination – returns ALL)
router.get('/', async (req, res, next) => {
  try {
    // v1 returns everything; no limit. Safe because in v1 era the
    // dataset was small. Demonstrates the problem that motivated v2 pagination.
    const { data } = await productSvc.listProducts({ limit: 1000, page: 1, ...req.query });
    return v1List(res, transformer.manyToV1(data));
  } catch (err) { next(err); }
});

// ── GET /api/v1/products/:id
router.get('/:id', async (req, res, next) => {
  try {
    const product = await productSvc.getProductById(req.params.id);
    await productSvc.incrementViews(req.params.id);
    return v1Success(res, transformer.toV1(product));
  } catch (err) { next(err); }
});

// ── POST /api/v1/products  (requires Basic Auth)
router.post('/', auth.seller, validate(createProduct), async (req, res, next) => {
  try {
    const product = await productSvc.createProduct(req.body, req.user.id);
    return v1Success(res, transformer.toV1(product), { status: 201, message: 'Product created successfully.' });
  } catch (err) { next(err); }
});

// ── PUT /api/v1/products/:id  (full replace; no PATCH in v1)
router.put('/:id', auth.seller, validate(updateProduct), async (req, res, next) => {
  try {
    const product = await productSvc.replaceProduct(req.params.id, req.body, req.user.id);
    return v1Success(res, transformer.toV1(product), { message: 'Product updated successfully.' });
  } catch (err) { next(err); }
});

// ── DELETE /api/v1/products/:id
router.delete('/:id', auth.seller, async (req, res, next) => {
  try {
    await productSvc.deleteProduct(req.params.id, req.user.id);
    return v1Success(res, null, { message: 'Product deleted successfully.' });
  } catch (err) { next(err); }
});

module.exports = router;
