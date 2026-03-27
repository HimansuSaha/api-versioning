'use strict';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-for-shopstream';
process.env.SEED_ADMIN_PASSWORD = 'AdminTest123!';
process.env.SEED_SELLER_PASSWORD = 'SellerTest123!';
process.env.SEED_BUYER_PASSWORD = 'BuyerTest123!';

const app = require('../../src/app');
const { seedDatabase } = require('../../src/data/seed');

async function initTestApp() {
  await seedDatabase();
  return app;
}

module.exports = { app, initTestApp };
