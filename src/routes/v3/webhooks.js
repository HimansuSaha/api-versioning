'use strict';

/**
 * src/routes/v3/webhooks.js
 *
 * Webhook management endpoint demonstrating a new capability in v3.
 * Secrets are provided by API clients at request time and are NEVER hardcoded.
 */

const express  = require('express');
const { v4: uuidv4 } = require('uuid');
const router   = express.Router();
const auth     = require('../../middleware/auth');
const { validate, createWebhook } = require('../../validators/v3Schemas');
const store    = require('../../data/store');
const { v3Success, v3List } = require('../../utils/response');

router.get('/', auth.required, async (req, res, next) => {
  try {
    const items = store.findAll('webhooks', { filter: { ownerId: req.user.id }, sort: { createdAt: 'desc' } });
    return v3List(res, req, items, { total: items.length }, { resourcePath: '/api/v3/webhooks' });
  } catch (err) { next(err); }
});

router.post('/', auth.required, validate(createWebhook), async (req, res, next) => {
  try {
    const now = new Date().toISOString();
    const webhook = {
      id:        uuidv4(),
      ownerId:   req.user.id,
      url:       req.body.url,
      events:    req.body.events,
      // Stored as supplied by the client. In a real app, you might encrypt at rest.
      secret:    req.body.secret,
      active:    req.body.active,
      createdAt: now,
      updatedAt: now,
    };
    store.create('webhooks', webhook.id, webhook);
    return v3Success(res, req, {
      ...webhook,
      _links: { self: { href: `/api/v3/webhooks/${webhook.id}` } },
    }, { status: 201 });
  } catch (err) { next(err); }
});

router.delete('/:id', auth.required, async (req, res, next) => {
  try {
    const existing = store.findById('webhooks', req.params.id);
    if (!existing) return res.status(404).json({ title: 'Not Found', status: 404, detail: 'Webhook not found.' });
    if (existing.ownerId !== req.user.id) return res.status(403).json({ title: 'Forbidden', status: 403, detail: 'Not your webhook.' });
    store.delete('webhooks', req.params.id);
    return res.status(204).end();
  } catch (err) { next(err); }
});

module.exports = router;
