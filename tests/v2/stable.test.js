'use strict';

const request = require('supertest');
const { app, initTestApp } = require('../helpers/testApp');

beforeAll(async () => {
  await initTestApp();
});

describe('v2 stable contract', () => {
  test('auth login returns JWT token', async () => {
    const res = await request(app)
      .post('/api/v2/auth/login')
      .send({ email: 'alice@shopstream.example', password: 'SellerTest123!' });

    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.email).toBe('alice@shopstream.example');
  });

  test('products expose new pricing object and deprecated price field', async () => {
    const res = await request(app).get('/api/v2/products?page=1&limit=5');

    expect(res.status).toBe(200);
    expect(res.headers['x-deprecated-fields']).toBe('price');
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.meta.pagination.page).toBe(1);

    const product = res.body.data[0];
    expect(product).toHaveProperty('pricing');
    expect(product).toHaveProperty('price');
  });
});
