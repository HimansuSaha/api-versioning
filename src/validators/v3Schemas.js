'use strict';

/**
 * src/validators/v3Schemas.js
 * v3 adds bulk operations, webhooks, and extended validations.
 */

const Joi = require('joi');

const bulkCreateProducts = Joi.object({
  products: Joi.array().items(
    Joi.object({
      name:        Joi.string().min(2).max(200).required(),
      description: Joi.string().min(10).max(10000).required(),
      pricing: Joi.object({
        base:     Joi.number().min(0).required(),
        currency: Joi.string().length(3).uppercase().default('USD'),
      }).required(),
      inventory: Joi.object({
        sku:      Joi.string().required(),
        quantity: Joi.number().integer().min(0).required(),
      }).required(),
    })
  ).min(1).max(50).required(),
});

const bulkDeleteProducts = Joi.object({
  ids: Joi.array().items(Joi.string()).min(1).max(100).required(),
});

const createWebhook = Joi.object({
  url:    Joi.string().uri({ scheme: ['https'] }).required(),
  events: Joi.array().items(
    Joi.string().valid(
      'product.created', 'product.updated', 'product.deleted',
      'order.created', 'order.status_changed', 'order.delivered',
      'review.created', 'user.registered'
    )
  ).min(1).required(),
  secret: Joi.string().min(16).max(256).required(),
  active: Joi.boolean().default(true),
});

const fieldSelection = Joi.object({
  fields: Joi.string().pattern(/^[a-zA-Z0-9_.,]+$/).optional(),
  cursor: Joi.string().optional(),
  limit:  Joi.number().integer().min(1).max(100).optional(),
  sort:   Joi.string().optional(),
});

function validate(schema, { source = 'body' } = {}) {
  return (req, res, next) => {
    const target = source === 'query' ? req.query : req.body;
    const { error, value } = schema.validate(target, { abortEarly: false, stripUnknown: true });
    if (error) {
      return res.status(400).json({
        type:      'https://shopstream.example.com/errors/validation',
        title:     'Validation Error',
        status:    400,
        detail:    'Request body contains validation errors.',
        requestId: req.id,
        timestamp: new Date().toISOString(),
        errors: error.details.map(d => ({
          field:   d.path.join('.'),
          message: d.message,
          code:    d.type,
          value:   d.context?.value,
        })),
      });
    }
    if (source === 'query') req.query = value;
    else req.body = value;
    next();
  };
}

module.exports = { bulkCreateProducts, bulkDeleteProducts, createWebhook, fieldSelection, validate };
