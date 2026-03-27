'use strict';

const express  = require('express');
const router   = express.Router();
const auth     = require('../../middleware/auth');
const userSvc  = require('../../services/userService');
const transformer = require('../../transformers/userTransformer');
const { v3Success, v3List } = require('../../utils/response');

router.get('/', auth.admin, async (req, res, next) => {
  try {
    const users = await userSvc.listUsers(req.query);
    return v3List(res, req, transformer.manyToV3(users), { total: users.length }, { resourcePath: '/api/v3/users' });
  } catch (err) { next(err); }
});

router.get('/me', auth.required, async (req, res, next) => {
  try {
    const user = await userSvc.getUserById(req.user.id);
    return v3Success(res, req, transformer.toV3(user));
  } catch (err) { next(err); }
});

router.get('/:id', auth.required, async (req, res, next) => {
  try {
    const user = await userSvc.getUserById(req.params.id);
    return v3Success(res, req, transformer.toV3(user));
  } catch (err) { next(err); }
});

router.patch('/me', auth.required, async (req, res, next) => {
  try {
    const user = await userSvc.updateProfile(req.user.id, req.body);
    return v3Success(res, req, transformer.toV3(user));
  } catch (err) { next(err); }
});

module.exports = router;
