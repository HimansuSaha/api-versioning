'use strict';

/**
 * src/routes/v3/products.js
 *
 * v3 demonstrates the latest API contract:
 *  - Cursor pagination (?cursor=...&limit=20)
 *  - Field selection (?fields=id,name,pricing.base)
 *  - HATEOAS _links in each resource
 *  - Bulk operations
 *  - price field REMOVED (breaking change from v2)
 */

const express  = require('express');
const router   = express.Router();
const auth     = require('../../middleware/auth');
const productSvc  = require('../../services/productService');
const reviewSvc   = require('../../services/reviewService');
const transformer = require('../../transformers/productTransformer');
const { v3Success, v3List } = require('../../utils/response');
const { parseFieldSelection } = require('../../utils/pagination');
const { validate, bulkCreateProducts, bulkDeleteProducts, fieldSelection } = require('../../validators/v3Schemas');
const { validate: validateV2, createProduct, patchProduct } = require('../../validators/v2Schemas');

// ── Bulk routes must come before /:id to avoid path conflicts
router.post('/bulk', auth.scope('products:write:own'), validate(bulkCreateProducts), async (req, res, next) => {
  try {
    const created = await productSvc.bulkCreateProducts(req.body.products, req.user.id);
    return v3Success(res, req, transformer.manyToV3(created, { req }), {
      status: 201,
      meta: { count: created.length },
      links: { self: { href: '/api/v3/products/bulk' } },
    });
  } catch (err) { next(err); }
});

router.delete('/bulk', auth.scope('products:write:own'), validate(bulkDeleteProducts), async (req, res, next) => {
  try {
    const result = await productSvc.bulkDeleteProducts(req.body.ids, req.user.id);
    return v3Success(res, req, result);
  } catch (err) { next(err); }
});

router.get('/', validate(fieldSelection, { source: 'query' }), async (req, res, next) => {
  try {
    const result = await productSvc.listProductsCursor(req.query);
    const fields = parseFieldSelection(req.query);
    return v3List(
      res,
      req,
      transformer.manyToV3(result.data, { fields, req }),
      result.meta,
      { resourcePath: '/api/v3/products' }
    );
  } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const product = await productSvc.getProductById(req.params.id);
    await productSvc.incrementViews(req.params.id);
    const fields = parseFieldSelection(req.query);
    return v3Success(res, req, transformer.toV3(product, { fields, req }));
  } catch (err) { next(err); }
});

router.get('/:id/reviews', async (req, res, next) => {
  try {
    const reviews = await reviewSvc.listReviews(req.params.id, req.query);
    return v3List(res, req, reviews, { total: reviews.length }, { resourcePath: `/api/v3/products/${req.params.id}/reviews` });
  } catch (err) { next(err); }
});

router.post('/', auth.scope('products:write:own'), validateV2(createProduct), async (req, res, next) => {
  try {
    const product = await productSvc.createProduct(req.body, req.user.id);
    return v3Success(res, req, transformer.toV3(product, { req }), { status: 201 });
  } catch (err) { next(err); }
});

router.patch('/:id', auth.scope('products:write:own'), validateV2(patchProduct), async (req, res, next) => {
  try {
    const product = await productSvc.patchProduct(req.params.id, req.body, req.user.id);
    return v3Success(res, req, transformer.toV3(product, { req }));
  } catch (err) { next(err); }
});

router.delete('/:id', auth.scope('products:write:own'), async (req, res, next) => {
  try {
    await productSvc.deleteProduct(req.params.id, req.user.id);
    return res.status(204).end();
  } catch (err) { next(err); }
});

module.exports = router;
