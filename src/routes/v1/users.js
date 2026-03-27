'use strict';

const express  = require('express');
const router   = express.Router();
const auth     = require('../../middleware/auth');
const userSvc  = require('../../services/userService');
const transformer = require('../../transformers/userTransformer');
const { v1Success, v1List } = require('../../utils/response');

// ── GET /api/v1/users  (admin only)
router.get('/', auth.admin, async (req, res, next) => {
  try {
    const users = await userSvc.listUsers(req.query);
    return v1List(res, transformer.manyToV1(users));
  } catch (err) { next(err); }
});

// ── GET /api/v1/users/me  (own profile)
router.get('/me', auth.required, async (req, res, next) => {
  try {
    const user = await userSvc.getUserById(req.user.id);
    return v1Success(res, transformer.toV1(user));
  } catch (err) { next(err); }
});

// ── GET /api/v1/users/:id
router.get('/:id', auth.required, async (req, res, next) => {
  try {
    const user = await userSvc.getUserById(req.params.id);
    return v1Success(res, transformer.toV1(user));
  } catch (err) { next(err); }
});

module.exports = router;
