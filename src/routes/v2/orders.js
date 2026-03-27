'use strict';

const express  = require('express');
const router   = express.Router();
const auth     = require('../../middleware/auth');
const { validate, createOrder } = require('../../validators/v2Schemas');
const orderSvc    = require('../../services/orderService');
const transformer = require('../../transformers/orderTransformer');
const { v2Success, v2List } = require('../../utils/response');

router.get('/', auth.required, async (req, res, next) => {
  try {
    const orders = await orderSvc.listOrders(req.user.id, req.user.role, req.query);
    return v2List(res, transformer.manyToV2(orders), { total: orders.length });
  } catch (err) { next(err); }
});

router.get('/:id', auth.required, async (req, res, next) => {
  try {
    const order = await orderSvc.getOrderById(req.params.id, req.user.id, req.user.role);
    return v2Success(res, transformer.toV2(order));
  } catch (err) { next(err); }
});

router.post('/', auth.required, validate(createOrder), async (req, res, next) => {
  try {
    const order = await orderSvc.createOrder(req.body, req.user.id);
    return v2Success(res, transformer.toV2(order), { status: 201 });
  } catch (err) { next(err); }
});

router.patch('/:id/status', auth.required, async (req, res, next) => {
  try {
    const { status, note } = req.body;
    const order = await orderSvc.updateOrderStatus(req.params.id, status, note, req.user.id, req.user.role);
    return v2Success(res, transformer.toV2(order));
  } catch (err) { next(err); }
});

module.exports = router;
