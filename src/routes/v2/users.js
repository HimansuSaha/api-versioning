'use strict';

const express  = require('express');
const router   = express.Router();
const auth     = require('../../middleware/auth');
const userSvc  = require('../../services/userService');
const transformer = require('../../transformers/userTransformer');
const { v2Success, v2List } = require('../../utils/response');

router.get('/',    auth.admin, async (req, res, next) => {
  try {
    const users = await userSvc.listUsers(req.query);
    return v2List(res, transformer.manyToV2(users), { total: users.length });
  } catch (err) { next(err); }
});

router.get('/me',  auth.required, async (req, res, next) => {
  try {
    const user = await userSvc.getUserById(req.user.id);
    return v2Success(res, transformer.toV2(user));
  } catch (err) { next(err); }
});

router.get('/:id', auth.required, async (req, res, next) => {
  try {
    const user = await userSvc.getUserById(req.params.id);
    return v2Success(res, transformer.toV2(user));
  } catch (err) { next(err); }
});

router.patch('/me', auth.required, async (req, res, next) => {
  try {
    const user = await userSvc.updateProfile(req.user.id, req.body);
    return v2Success(res, transformer.toV2(user));
  } catch (err) { next(err); }
});

module.exports = router;
