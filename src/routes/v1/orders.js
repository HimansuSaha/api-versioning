'use strict';

const express  = require('express');
const router   = express.Router();
const auth     = require('../../middleware/auth');
const { validate, createOrder } = require('../../validators/v1Schemas');
const orderSvc    = require('../../services/orderService');
const transformer = require('../../transformers/orderTransformer');
const { v1Success, v1List } = require('../../utils/response');

// ── GET /api/v1/orders
router.get('/', auth.required, async (req, res, next) => {
  try {
    const orders = await orderSvc.listOrders(req.user.id, req.user.role, req.query);
    return v1List(res, transformer.manyToV1(orders));
  } catch (err) { next(err); }
});

// ── GET /api/v1/orders/:id
router.get('/:id', auth.required, async (req, res, next) => {
  try {
    const order = await orderSvc.getOrderById(req.params.id, req.user.id, req.user.role);
    return v1Success(res, transformer.toV1(order));
  } catch (err) { next(err); }
});

// ── POST /api/v1/orders  (v1 uses product IDs array, no line item detail)
router.post('/', auth.required, validate(createOrder), async (req, res, next) => {
  try {
    // v1 body: { products: ['id1','id2'], shippingAddress: {...} }
    // Normalise to v2 lineItems format internally
    const normalised = {
      lineItems: (req.body.products || []).map(id => ({ productId: id, quantity: 1 })),
      shippingAddress: req.body.shippingAddress,
      paymentMethod: 'card',
      notes: '',
    };
    const order = await orderSvc.createOrder(normalised, req.user.id);
    return v1Success(res, transformer.toV1(order), { status: 201, message: 'Order placed.' });
  } catch (err) { next(err); }
});

module.exports = router;
