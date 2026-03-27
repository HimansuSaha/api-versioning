'use strict';

/**
 * src/validators/v1Schemas.js – Joi schemas for v1 request bodies
 * v1 used simpler field names (price, stock, category string).
 */

const Joi = require('joi');

const createProduct = Joi.object({
  name:        Joi.string().min(2).max(200).required(),
  description: Joi.string().min(10).max(5000).required(),
  price:       Joi.number().min(0).required(),
  category:    Joi.string().min(2).max(100).required(),
  stock:       Joi.number().integer().min(0).required(),
  images:      Joi.array().items(Joi.string().uri()).default([]),
});

const updateProduct = Joi.object({
  name:        Joi.string().min(2).max(200),
  description: Joi.string().min(10).max(5000),
  price:       Joi.number().min(0),
  category:    Joi.string().min(2).max(100),
  stock:       Joi.number().integer().min(0),
  images:      Joi.array().items(Joi.string().uri()),
}).min(1);

const createOrder = Joi.object({
  products: Joi.array().items(Joi.string()).min(1).required(),
  shippingAddress: Joi.object({
    street:  Joi.string().required(),
    city:    Joi.string().required(),
    state:   Joi.string().required(),
    country: Joi.string().length(2).required(),
    zipCode: Joi.string().required(),
  }).required(),
});

const createReview = Joi.object({
  rating:  Joi.number().integer().min(1).max(5).required(),
  title:   Joi.string().min(3).max(150).required(),
  body:    Joi.string().min(10).max(2000).required(),
});

function validate(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });
    if (error) {
      return res.status(400).json({
        status:  'error',
        message: error.details.map(d => d.message).join('; '),
      });
    }
    req.body = value;
    next();
  };
}

module.exports = { createProduct, updateProduct, createOrder, createReview, validate };
