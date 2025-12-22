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

## Phase P2: Data Modeling - ExpenseCoverageRequest Resource + CRUD

**Date:** 2024-12-21

### What Changed

Implemented the ExpenseCoverageRequest resource with full CRUD operations:

1. **Mongoose Model** (`src/models/expenseCoverageRequest.model.js`)
   - ExpenseCoverageRequest with embedded items, notes, attachments
   - Status enum: draft, submitted, returned, approved, paid
   - Indexes on employeeId, status, createdAt

2. **Repository Layer** (`src/repositories/expenseCoverageRequest.repository.js`)
   - create, findById, findAll, update, updateStatus, addNote, delete

3. **Service Layer** (`src/services/expenseCoverageRequest.service.js`)
   - Business logic and validation
   - Amount validation (totalAmountILS must match sum of items)
   - Date validation (invoiceDate cannot be future)
   - Status transitions (only draft can be edited/submitted)

4. **Controller & Routes**
   - `POST /api/v1/expense-coverage-requests` - Create (as draft)
   - `GET /api/v1/expense-coverage-requests` - List with pagination/filter/sort
   - `GET /api/v1/expense-coverage-requests/:id` - Get by ID
   - `PATCH /api/v1/expense-coverage-requests/:id` - Update (draft only)
   - `POST /api/v1/expense-coverage-requests/:id/submit` - Submit draft

5. **Tests** (`src/tests/expenseCoverageRequest.test.js`)
   - 16 integration tests using mongodb-memory-server
   - Test database setup utilities (`src/tests/setup.js`)

### How to Run

```bash
# Run tests
pnpm test

# Test endpoints manually
curl -X POST http://localhost:3000/api/v1/expense-coverage-requests \
  -H "Content-Type: application/json" \
  -d '{
    "employeeId": "507f1f77bcf86cd799439011",
    "projectId": "507f1f77bcf86cd799439012",
    "totalAmountILS": 100,
    "totalAmountILSText": "One hundred shekels",
    "items": [{
      "statement": "Office supplies",
      "invoiceDate": "2024-01-15",
      "invoiceType": "Receipt",
      "supplier": "Office Store",
      "amountILS": 100
    }]
  }'
```

### Breaking Changes

None - new resource added.

---

## Phase P3: Authentication - JWT Basics

**Date:** 2024-12-21

### What Changed

Implemented JWT-based authentication:

1. **User Model** (`src/models/user.model.js`)
   - bcrypt password hashing (pre-save hook)
   - `comparePassword()` method
   - Never exposes passwordHash in JSON

2. **Auth Service** (`src/services/auth.service.js`)
   - `register()` - Creates user with validation
   - `login()` - Returns JWT if credentials valid
   - `generateToken()` / `verifyToken()`

3. **Auth Middleware** (`src/middlewares/auth.middleware.js`)
   - `requireAuth` - Validates Bearer token
   - `requireRoles()` - Role-based access control

4. **Endpoints**
   - `POST /api/v1/auth/register` - Register new user
   - `POST /api/v1/auth/login` - Get JWT token
   - `GET /api/v1/auth/me` - Get current user (protected)

5. **Configuration**
   - Added `JWT_SECRET` and `JWT_EXPIRES_IN` to config
   - Default token expiry: 15 minutes

6. **Tests** (`src/tests/auth.test.js`)
   - 12 integration tests for auth flows

### How to Run

```bash
# Register
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"test@example.com","password":"password123"}'

# Login
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# Access protected route
curl http://localhost:3000/api/v1/auth/me \
  -H "Authorization: Bearer <token>"
```

### Breaking Changes

None - new feature added.

---

## Phase P4: Authorization - Role-Based Access Control + Workflow

**Date:** 2024-12-22

### What Changed

Implemented authorization and workflow transitions:

1. **Protected Routes**
   - All expense coverage endpoints require authentication
   - `employeeId` auto-set from authenticated user

2. **Ownership Enforcement**
   - Employees can only access their own requests
   - Managers see own + submitted requests for approval
   - Head HR / CEO see all requests
   - Accountants see approved/paid requests

3. **Workflow Transitions**
   - `POST /:id/return` - manager/hr/ceo returns submitted → returned
   - `POST /:id/approve` - manager approves submitted → approved
   - `POST /:id/pay` - accountant marks approved → paid
   - Managers cannot approve their own requests

4. **Tests** - 14 new authorization and workflow tests

### Status Flow

```
draft → submitted → approved → paid
         ↓
      returned → (employee edits) → draft
```

### Breaking Changes

- All expense coverage endpoints now require authentication (Bearer token)
- `employeeId` is no longer accepted in request body (auto-set from token)

---

## Phase P5: Input Validation & Sanitization

**Date:** 2024-12-22

### What Changed

Implemented request body validation using express-validator:

1. **Validators** (`src/validators/`)
   - `auth.validator.js` - register/login validation
   - `expenseCoverageRequest.validator.js` - create/update/return validation

2. **Validation Middleware** (`src/middlewares/validate.middleware.js`)
   - Collects validation errors
   - Returns structured error response with field-level details

3. **Validation Features**
   - Email format validation + normalization
   - Password minimum length (8 chars)
   - MongoDB ObjectId format validation
   - Array item validation
   - String trimming and sanitization

### Validation Error Format

```json
{
  "data": null,
  "meta": { "requestId": "...", "timestamp": "..." },
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [{ "field": "email", "message": "Invalid email format" }]
  }
}
```

### Breaking Changes

Validation errors now return `details` array instead of single message.

---

## Phase P6: Capstone Review - API Versioning + Final Documentation

**Date:** 2024-12-22

### What Changed

Final phase completing the backend training:

1. **API Versioning Strategy**
   - URL-based versioning documented (`/api/v1/`)
   - Deprecation flow explained

2. **README Update**
   - All learning goals checklist
   - Complete endpoint reference
   - Architecture diagram
   - Environment variables

3. **Final Stats**
   - 66 tests passing
   - 6 phases complete
   - All 13 learning goals achieved

### Project Complete! 🎉

---

<!-- Training project completed -->
