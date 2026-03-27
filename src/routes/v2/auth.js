'use strict';

/**
 * src/routes/v2/auth.js – JWT authentication endpoints
 */

const express  = require('express');
const router   = express.Router();
const { validate, login, register } = require('../../validators/v2Schemas');
const userSvc  = require('../../services/userService');
const transformer = require('../../transformers/userTransformer');
const { v2Success } = require('../../utils/response');
const auth     = require('../../middleware/auth');

/**
 * @swagger
 * /api/v2/auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Register a new user
 */
router.post('/register', validate(register), async (req, res, next) => {
  try {
    const { user, token } = await userSvc.register(req.body);
    return v2Success(res, {
      user:  transformer.toV2(user),
      token,
      tokenType: 'Bearer',
      expiresIn: '7d',
    }, { status: 201 });
  } catch (err) { next(err); }
});

/**
 * @swagger
 * /api/v2/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Login and receive JWT
 */
router.post('/login', validate(login), async (req, res, next) => {
  try {
    const { user, token } = await userSvc.login(req.body.email, req.body.password);
    return v2Success(res, {
      user:  transformer.toV2(user),
      token,
      tokenType: 'Bearer',
      expiresIn: '7d',
    });
  } catch (err) { next(err); }
});

/**
 * @swagger
 * /api/v2/auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Get current user profile
 *     security:
 *       - BearerAuth: []
 */
router.get('/me', auth.required, async (req, res, next) => {
  try {
    const user = await userSvc.getUserById(req.user.id);
    return v2Success(res, transformer.toV2(user));
  } catch (err) { next(err); }
});

module.exports = router;
