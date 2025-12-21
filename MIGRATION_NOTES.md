# Migration Notes

This document tracks changes for each phase of the training project.

---

## Phase P0: Base Skeleton + Tooling + Health Endpoint

**Date:** 2024-12-21

### What Changed

Created the foundational Express.js project structure with:

1. **Project Configuration**
   - `package.json` with ES Modules, scripts, and dependencies
   - `.env.example` for environment variables
   - `.eslintrc.json` and `.prettierrc` for code quality
   - `jest.config.js` for testing setup

2. **Core Application**
   - `src/app.js` - Express app factory with middleware chain
   - `src/server.js` - Entry point with MongoDB connection

3. **Configuration**
   - `src/config/index.js` - Centralized config from env vars
   - `src/config/db.js` - MongoDB connection with retry logic (5 retries, 5s delay)

4. **Middleware**
   - `requestId.middleware.js` - UUID correlation for requests
   - `requestLogger.middleware.js` - Minimal request logging
   - `notFound.middleware.js` - 404 handler
   - `errorHandler.middleware.js` - Global error handler

5. **Health Endpoint**
   - `GET /health` - Returns status, uptime, timestamp

6. **Response Envelope**
   - All responses use `{ data, meta, error }` format

7. **Documentation**
   - OpenAPI 3.0 spec at `src/docs/openapi.yaml`
   - Swagger UI available at `/docs`

8. **Tests**
   - Health endpoint tests with Jest + Supertest

### How to Run

```bash
# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Start MongoDB locally (required)
# mongod --dbpath /path/to/data

# Run in development mode
npm run dev

# Run tests
npm test

# Verify endpoints
curl http://localhost:3000/health
curl http://localhost:3000/docs  # Open in browser
```

### Breaking Changes

None - this is the initial setup.

---

## Phase P1: API Conventions - Response Envelope + Pagination/Filter/Sort Utilities

**Date:** 2024-12-21

### What Changed

Extended the skeleton to support consistent API conventions for list endpoints:

1. **Query Parsing Utilities** (`src/utils/queryParser.js`)
   - `parsePagination(query, options)` - Parse page/limit with defaults and caps
   - `parseSort(query, allowedFields)` - Parse sort parameter with allowlist
   - `parseFilters(query, allowedFields)` - Parse filter[field]=value with allowlist
   - `buildMongoQuery(filters, fieldTypes)` - Convert filters to Mongoose query
   - `buildPaginationMeta(page, limit, totalItems)` - Build pagination response meta

2. **Query Parser Middleware** (`src/middlewares/queryParser.middleware.js`)
   - Factory middleware that parses query params
   - Attaches `req.pagination`, `req.sort`, `req.filters`, `req.mongoQuery`

3. **Enhanced Response Helpers** (`src/utils/responseHelpers.js`)
   - Added `successList(res, data, paginationInfo)` for paginated responses
   - Added `created(res, data)` convenience wrapper for 201 responses

4. **OpenAPI Documentation** (`src/docs/openapi.yaml`)
   - Added `PageParam`, `LimitParam`, `SortParam` query parameters
   - Added `PaginationMeta` schema
   - Added common error responses (BadRequest, NotFound, InternalError)

5. **Tests** (`src/tests/queryParser.test.js`)
   - 35 new unit tests for all query parsing utilities

### Query Parameter Formats

```bash
# Pagination
GET /api/v1/items?page=2&limit=25

# Sorting (- prefix for descending)
GET /api/v1/items?sort=-createdAt,name

# Filtering
GET /api/v1/items?filter[status]=active&filter[type]=expense

# Combined
GET /api/v1/items?page=1&limit=20&sort=-createdAt&filter[status]=active
```

### How to Use

```javascript
import { queryParserMiddleware } from './middlewares/index.js';

router.get(
  '/items',
  queryParserMiddleware({
    allowedSortFields: ['createdAt', 'name'],
    allowedFilterFields: ['status', 'type'],
  }),
  controller.list
);
```

### Breaking Changes

None - these are new utilities for future endpoints.

---

<!-- Future phases will be added below -->
