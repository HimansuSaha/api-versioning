'use strict';

const request = require('supertest');
const { app, initTestApp } = require('../helpers/testApp');

beforeAll(async () => {
  await initTestApp();
});

describe('v1 backward compatibility', () => {
  test('returns deprecated headers and legacy product shape', async () => {
    const res = await request(app).get('/api/v1/products');

    expect(res.status).toBe(200);
    expect(res.headers.deprecation).toBeDefined();
    expect(res.headers.sunset).toBeDefined();
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);

    const product = res.body.data[0];
    expect(product).toHaveProperty('price');
    expect(product).toHaveProperty('stock');
    expect(product).toHaveProperty('images');
    expect(product).not.toHaveProperty('pricing');
  });

  test('resolves /users/me instead of treating it as an id route', async () => {
    const basic = Buffer.from('alice@shopstream.example:SellerTest123!').toString('base64');
    const res = await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', `Basic ${basic}`);

    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe('alice@shopstream.example');
  });
});
