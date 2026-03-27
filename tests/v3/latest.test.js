'use strict';

const request = require('supertest');
const { app, initTestApp } = require('../helpers/testApp');

async function loginSeller() {
  const res = await request(app)
    .post('/api/v3/auth/login')
    .send({ email: 'alice@shopstream.example', password: 'SellerTest123!' });
  return res.body.data.token;
}

beforeAll(async () => {
  await initTestApp();
});

describe('v3 latest contract', () => {
  test('products support field selection and no deprecated price field', async () => {
    const res = await request(app).get('/api/v3/products?limit=3&fields=id,name,pricing.base');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.meta.version).toBe('3.0');

    const product = res.body.data[0];
    expect(product).toHaveProperty('id');
    expect(product).toHaveProperty('name');
    expect(product).toHaveProperty('pricing');
    expect(product.pricing).toHaveProperty('base');
    expect(product).not.toHaveProperty('price');
  });

  test('bulk create route is reachable and not shadowed by /:id', async () => {
    const token = await loginSeller();
    const res = await request(app)
      .post('/api/v3/products/bulk')
      .set('Authorization', `Bearer ${token}`)
      .send({
        products: [
          {
            name: 'Bulk Demo Product',
            description: 'Bulk-created product for route verification in v3.',
            pricing: { base: 99, currency: 'USD' },
            inventory: { sku: 'BULK-DEMO-001', quantity: 5 },
          },
        ],
      });

    expect(res.status).toBe(201);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.meta.count).toBe(1);
  });
});
