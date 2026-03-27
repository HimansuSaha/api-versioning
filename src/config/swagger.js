'use strict';

/**
 * src/config/swagger.js
 *
 * OpenAPI 3.0 specification for all three API versions.
 * Access the interactive UI at http://localhost:3000/api-docs
 */

const swaggerJsDoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title:   'ShopStream API',
      version: '3.0.0',
      description: `
## The Complete Guide to API Versioning

ShopStream is a social commerce platform that demonstrates **every major API versioning
strategy** used in production high-traffic systems.

### Versioning Strategies Demonstrated

| Strategy | Endpoint Pattern | Notes |
|---|---|---|
| URL Path | \`/api/v1/\` \`/api/v2/\` \`/api/v3/\` | Most explicit, cacheable |
| Request Header | \`API-Version: 2\` | Clean URLs, harder to test |
| Content Negotiation | \`Accept: application/vnd.shopstream.v2+json\` | REST-pure |
| Query Parameter | \`?api-version=2\` | Simple, but pollutes cache keys |

### Version Lifecycle

- **v1** – Deprecated (sunset: Jan 2026). Returns \`Deprecation\` + \`Sunset\` headers.
- **v2** – Current stable. Full feature set with pagination, JWT auth.
- **v3** – Latest. Cursor pagination, field selection, HATEOAS, bulk ops.

### Backward Compatibility Patterns

- **Additive fields**: New fields are added without removing old ones.
- **Field renaming with adapter**: \`price\` → \`pricing\` object; v1 clients still receive \`price\`.
- **Error format evolution**: v1 simple → v2 RFC 7807 → v3 extended RFC 7807.
- **Auth upgrade**: v1 Basic auth → v2/v3 JWT.
- **Pagination addition**: v1 returns all → v2 offset pagination → v3 cursor pagination.
      `,
      contact: {
        name:  'ShopStream Engineering',
        url:   'https://github.com/shopstream/api',
        email: 'api-support@shopstream.example.com',
      },
      license: { name: 'MIT' },
    },
    servers: [
      { url: '/api/v3', description: 'v3 – Latest' },
      { url: '/api/v2', description: 'v2 – Stable' },
      { url: '/api/v1', description: 'v1 – Deprecated' },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT token obtained from POST /api/v2/auth/login',
        },
        BasicAuth: {
          type: 'http',
          scheme: 'basic',
          description: 'v1 only – base64(username:password)',
        },
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            type:     { type: 'string', example: 'https://shopstream.example.com/errors/not-found' },
            title:    { type: 'string', example: 'Resource Not Found' },
            status:   { type: 'integer', example: 404 },
            detail:   { type: 'string', example: 'Product with id abc123 does not exist' },
            instance: { type: 'string', example: '/api/v2/products/abc123' },
          },
        },
        Pagination: {
          type: 'object',
          properties: {
            page:       { type: 'integer', example: 1 },
            limit:      { type: 'integer', example: 20 },
            total:      { type: 'integer', example: 150 },
            totalPages: { type: 'integer', example: 8 },
            hasNext:    { type: 'boolean' },
            hasPrev:    { type: 'boolean' },
          },
        },
      },
    },
    tags: [
      { name: 'Auth',      description: 'Authentication endpoints' },
      { name: 'Products',  description: 'Product catalogue management' },
      { name: 'Orders',    description: 'Order lifecycle' },
      { name: 'Users',     description: 'User profile management' },
      { name: 'Reviews',   description: 'Product reviews & ratings' },
      { name: 'Analytics', description: 'Seller analytics (v2+)' },
      { name: 'Webhooks',  description: 'Webhook subscriptions (v3)' },
      { name: 'Bulk',      description: 'Bulk operations (v3)' },
      { name: 'Health',    description: 'Health & diagnostics' },
    ],
  },
  apis: ['./src/routes/**/*.js'],
};

module.exports = swaggerJsDoc(options);
