'use strict';

/**
 * src/validators/v2Schemas.js – Joi schemas for v2 request bodies
 * v2 uses the rich model: pricing object, inventory object, etc.
 */

const Joi = require('joi');

const emailSchema = Joi.string().email({ tlds: { allow: false } });

const pricingSchema = Joi.object({
  base:       Joi.number().min(0).required(),
  sale:       Joi.number().min(0).allow(null).default(null),
  currency:   Joi.string().length(3).uppercase().default('USD'),
  compareAt:  Joi.number().min(0).allow(null).default(null),
});

const inventorySchema = Joi.object({
  sku:               Joi.string().min(1).max(100).required(),
  quantity:          Joi.number().integer().min(0).required(),
  warehouse:         Joi.string().max(50).default('WH-DEFAULT'),
  lowStockThreshold: Joi.number().integer().min(0).default(5),
  trackInventory:    Joi.boolean().default(true),
});

const createProduct = Joi.object({
  name:             Joi.string().min(2).max(200).required(),
  description:      Joi.string().min(10).max(10000).required(),
  shortDescription: Joi.string().max(500).allow('').default(''),
  pricing:          pricingSchema.required(),
  category: Joi.object({
    id:   Joi.string().required(),
    name: Joi.string().required(),
    path: Joi.array().items(Joi.string()).default([]),
  }).required(),
  inventory: inventorySchema.required(),
  tags:      Joi.array().items(Joi.string().max(50)).max(20).default([]),
  status:    Joi.string().valid('active', 'draft', 'archived').default('draft'),
});

const patchProduct = Joi.object({
  name:             Joi.string().min(2).max(200),
  description:      Joi.string().min(10).max(10000),
  shortDescription: Joi.string().max(500).allow(''),
  pricing:          pricingSchema,
  inventory:        inventorySchema,
  tags:             Joi.array().items(Joi.string().max(50)).max(20),
  status:           Joi.string().valid('active', 'draft', 'archived'),
}).min(1);

const createOrder = Joi.object({
  lineItems: Joi.array().items(Joi.object({
    productId: Joi.string().required(),
    variantId: Joi.string().allow(null).default(null),
    quantity:  Joi.number().integer().min(1).required(),
  })).min(1).required(),
  shippingAddress: Joi.object({
    street:  Joi.string().required(),
    city:    Joi.string().required(),
    state:   Joi.string().required(),
    country: Joi.string().length(2).uppercase().required(),
    zipCode: Joi.string().required(),
  }).required(),
  paymentMethod: Joi.string().valid('card', 'paypal', 'bank_transfer').required(),
  notes:         Joi.string().max(500).allow('').default(''),
  couponCode:    Joi.string().max(50).allow('').default(''),
});

const createReview = Joi.object({
  productId: Joi.string().required(),
  orderId:   Joi.string().required(),
  rating:    Joi.number().integer().min(1).max(5).required(),
  title:     Joi.string().min(3).max(150).required(),
  body:      Joi.string().min(10).max(5000).required(),
});

const login = Joi.object({
  email:    emailSchema.required(),
  password: Joi.string().min(6).required(),
});

const register = Joi.object({
  username:  Joi.string().min(3).max(50).alphanum().required(),
  email:     emailSchema.required(),
  password:  Joi.string().min(8).max(128).required(),
  firstName: Joi.string().min(1).max(100).required(),
  lastName:  Joi.string().min(1).max(100).required(),
  role:      Joi.string().valid('buyer', 'seller').default('buyer'),
});

function validate(schema, { source = 'body' } = {}) {
  return (req, res, next) => {
    const target = source === 'query' ? req.query : req.body;
    const { error, value } = schema.validate(target, { abortEarly: false, stripUnknown: true });
    if (error) {
      return res.status(400).json({
        type:   'https://shopstream.example.com/errors/validation',
        title:  'Validation Error',
        status: 400,
        detail: 'Request body contains validation errors.',
        errors: error.details.map(d => ({
          field:   d.path.join('.'),
          message: d.message,
          code:    d.type,
        })),
      });
    }
    if (source === 'query') req.query = value;
    else req.body = value;
    next();
  };
}

module.exports = {
  createProduct, patchProduct,
  createOrder, createReview,
  login, register,
  validate,
};
