'use strict';

const request = require('supertest');
const { app, initTestApp } = require('./helpers/testApp');

beforeAll(async () => {
  await initTestApp();
});

describe('service health', () => {
  test('exposes overall API health and version states', async () => {
    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.versions.v1.status).toBe('deprecated');
    expect(Array.isArray(res.body.activeVersions)).toBe(true);
    expect(res.body.activeVersions).toContain('v1');
  });

  test('serves the frontend dashboard', async () => {
    const res = await request(app).get('/dashboard');

    expect(res.status).toBe(301);
    expect(res.headers.location).toBe('/dashboard/');
  });

  test('serves the dashboard index page', async () => {
    const res = await request(app).get('/dashboard/');

    expect(res.status).toBe(200);
    expect(res.text).toContain('ShopStream API Versioning Lab');
    expect(res.text).toContain('v1, v2, and v3 responses diverge');
  });
});
