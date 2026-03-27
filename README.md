# ShopStream API Versioning Demo

A complete JavaScript/Node.js demo for:

**The Complete Guide to API Versioning: Backward Compatibility Strategies for High-Traffic Systems**

This project models a realistic social-commerce / marketplace backend with enough surface area to demonstrate how versioning decisions affect real APIs used by professional teams: products, orders, users, reviews, analytics, authentication, pagination, bulk operations, and webhooks.

It is designed for public Git hosting:

- No secrets are committed.
- No API keys are embedded.
- No fixed demo passwords are embedded in source control.
- Local demo credentials are generated at runtime unless you provide your own via environment variables.
- Production installs require an explicit `JWT_SECRET`.

## What This Demo Shows

### Version lifecycle

- `v1` is deprecated and emits `Deprecation`, `Sunset`, and `Link` headers.
- `v2` is the stable release.
- `v3` is the latest release with modern API patterns.

### Backward compatibility strategies

- URL-path versioning: `/api/v1`, `/api/v2`, `/api/v3`
- Header-based version detection support: `API-Version: 2`
- Media-type version detection support: `Accept: application/vnd.shopstream.v2+json`
- Query-param version detection support: `?api-version=2`
- Field deprecation: `price` remains in `v2`, removed in `v3`
- Shape transformation adapters from one internal model to multiple public contracts
- Error contract evolution from legacy envelope to RFC 7807-style responses
- Auth migration from Basic Auth to JWT
- Pagination evolution from none -> offset -> cursor
- HATEOAS links and field selection in `v3`
- Bulk endpoints and webhooks in `v3`

## Domain Model

The demo simulates a high-traffic commerce platform with:

- Users: buyers, sellers, admins
- Products: rich catalog entries with pricing, inventory, variants, media, SEO, shipping, ratings
- Orders: line items, payment, fulfillment, status history
- Reviews: verified-purchase flow and rating aggregation
- Analytics: seller dashboard
- Webhooks: `v3` subscription model

## Architecture

```text
server.js
src/
  app.js
  config/
  data/
  middleware/
  routes/
    v1/
    v2/
    v3/
  services/
  transformers/
  utils/
  validators/
tests/
```

### Design principle

The internal data model is version-neutral.

Public API contracts are produced through versioned transformers:

- `src/transformers/productTransformer.js`
- `src/transformers/userTransformer.js`
- `src/transformers/orderTransformer.js`

That separation is the core backward-compatibility technique in this project.

## Quick Start

### 1. Install

```bash
npm install
```

### 2. Configure environment

```bash
copy .env.example .env
```

For local development, `JWT_SECRET` may be left empty and the app will generate an ephemeral value at runtime.

For production, set a strong `JWT_SECRET` explicitly.

### 3. Start the API

```bash
npm run dev
```

or

```bash
npm start
```

### 4. Open docs

- Swagger UI: `http://localhost:3000/api-docs`
- OpenAPI JSON: `http://localhost:3000/api-docs.json`
- Frontend dashboard: `http://localhost:3000/dashboard`
- Health: `http://localhost:3000/health`
- Migration guide: `http://localhost:3000/docs/migration/v1-to-v2`

## Runtime Demo Credentials

If you do not provide seed passwords through environment variables, the app generates local credentials at startup and logs them to the console.

If you want deterministic local credentials, set these before startup:

```env
SEED_ADMIN_PASSWORD=your-local-admin-password
SEED_SELLER_PASSWORD=your-local-seller-password
SEED_BUYER_PASSWORD=your-local-buyer-password
```

These values are optional and should not be committed.

## Recommended Demo Flow

### Scenario 1: Show legacy compatibility

Open the browser dashboard first if you want a visual side-by-side walkthrough:

```bash
http://localhost:3000/dashboard
```

The dashboard calls live endpoints and compares:

- `v1` deprecated headers and flat fields
- `v2` transitional compatibility fields such as `price`
- `v3` latest contract shape, cursor-oriented metadata, and richer nested objects

Then inspect the raw API directly:

```bash
curl http://localhost:3000/api/v1/products
```

Notice:

- Flat `price`
- Flat `stock`
- `images[]`
- No pagination
- Deprecation headers

### Scenario 2: Show transition contract

```bash
curl http://localhost:3000/api/v2/products?page=1&limit=5
```

Notice:

- `pricing` object added
- deprecated `price` still present
- pagination metadata
- `X-Deprecated-Fields: price`

### Scenario 3: Show latest contract

```bash
curl "http://localhost:3000/api/v3/products?limit=3&fields=id,name,pricing.base"
```

Notice:

- no `price` field
- cursor-based pagination metadata
- field selection
- richer `meta`

### Scenario 4: Show auth migration

`v1` write flows accept Basic Auth.

`v2` and `v3` require JWT:

```bash
curl -X POST http://localhost:3000/api/v2/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@shopstream.example","password":"YOUR_LOCAL_SELLER_PASSWORD"}'
```

### Scenario 5: Show v3 bulk operations

```bash
curl -X POST http://localhost:3000/api/v3/products/bulk \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "products": [
      {
        "name": "Bulk Demo Product",
        "description": "Created via v3 bulk endpoint",
        "pricing": { "base": 99, "currency": "USD" },
        "inventory": { "sku": "BULK-001", "quantity": 10 }
      }
    ]
  }'
```

## Version-by-Version Summary

### v1

- Deprecated
- Basic Auth allowed
- Legacy response envelope
- No pagination
- Simpler product and order shapes

### v2

- Stable
- JWT auth
- Offset pagination
- RFC 7807-style errors
- Transitional compatibility fields
- Seller analytics

### v3

- Latest
- Cursor pagination
- Field selection
- HATEOAS links
- Bulk operations
- Webhooks
- Scope-based authorization

## Testing

Run the full test suite:

```bash
npm test
```

Tests cover:

- `v1` deprecation headers and legacy shape
- `v1` route compatibility behavior
- `v2` JWT login and transitional fields
- `v3` field selection and bulk route behavior
- health/version state reporting

## Production Notes

This repo is a demo, but it is structured so the upgrade path to a real production service is clear:

- Replace the in-memory store with PostgreSQL, MongoDB, or another persistent datastore.
- Move webhook secrets to encrypted-at-rest storage.
- Add refresh tokens, token rotation, and account lockout policies.
- Add structured request tracing and centralized log shipping.
- Replace local seeding with fixture loading or migration-based bootstrap.
- Add contract tests and consumer-driven compatibility tests.
- Add CI/CD, SAST, DAST, and deployment automation.

## Security Notes

- `JWT_SECRET` is required in production.
- No secret values are hardcoded in the repository.
- `npm audit --omit=dev` is clean.
- Runtime-generated local credentials are intended only for local demo use.

## Scripts

```bash
npm start
npm run dev
npm test
npm run test:v1
npm run test:v2
npm run test:v3
npm run test:coverage
```

## License

MIT
