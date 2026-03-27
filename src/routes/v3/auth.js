'use strict';

const express  = require('express');
const router   = express.Router();
const { validate, login, register } = require('../../validators/v2Schemas');
const userSvc  = require('../../services/userService');
const transformer = require('../../transformers/userTransformer');
const { v3Success } = require('../../utils/response');
const auth     = require('../../middleware/auth');

router.post('/register', validate(register), async (req, res, next) => {
  try {
    const { user, token } = await userSvc.register(req.body);
    return v3Success(res, req, {
      user:  transformer.toV3(user),
      token,
      tokenType: 'Bearer',
      expiresIn: '7d',
    }, { status: 201 });
  } catch (err) { next(err); }
});

router.post('/login', validate(login), async (req, res, next) => {
  try {
    const { user, token } = await userSvc.login(req.body.email, req.body.password);
    return v3Success(res, req, {
      user:  transformer.toV3(user),
      token,
      tokenType: 'Bearer',
      expiresIn: '7d',
    });
  } catch (err) { next(err); }
});

router.get('/me', auth.required, async (req, res, next) => {
  try {
    const user = await userSvc.getUserById(req.user.id);
    return v3Success(res, req, transformer.toV3(user));
  } catch (err) { next(err); }
});

module.exports = router;
