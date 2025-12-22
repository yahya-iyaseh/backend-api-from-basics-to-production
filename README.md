# Expense Coverage API

Backend Training Project - A Node.js/Express/MongoDB API for managing expense coverage requests.

## Learning Goals Covered

- ✅ API design beyond CRUD (resource modeling, REST conventions)
- ✅ Pagination, filtering, sorting patterns
- ✅ HTTP status codes & consistent response formats
- ✅ Clean backend architecture (controller/service/repository)
- ✅ Data modeling & database access patterns
- ✅ Authentication vs authorization
- ✅ JWT implementation basics
- ✅ Role-based access control + ownership checks
- ✅ Input validation & sanitization
- ✅ Error handling strategy (global handler, error structure)
- ✅ API documentation (OpenAPI/Swagger)
- ✅ API versioning strategies
- ✅ Backend testing basics (unit vs integration)

---

## Tech Stack

| Category   | Technology                               |
| ---------- | ---------------------------------------- |
| Runtime    | Node.js (ES Modules)                     |
| Framework  | Express.js                               |
| Database   | MongoDB + Mongoose                       |
| Auth       | JWT (jsonwebtoken, bcryptjs)             |
| Validation | express-validator                        |
| Docs       | OpenAPI 3.0 + Swagger UI                 |
| Testing    | Jest + Supertest + mongodb-memory-server |
| Linting    | ESLint + Prettier                        |

---

## Project Structure

```
src/
├── app.js              # Express app configuration
├── server.js           # Server entry point
├── config/             # Configuration (env, database)
├── controllers/        # HTTP request handlers (thin layer)
├── services/           # Business logic layer
├── repositories/       # Data access layer
├── middlewares/        # Express middleware (auth, validation, error handling)
├── validators/         # express-validator schemas
├── models/             # Mongoose schemas
├── routes/             # Route definitions
├── utils/              # Helper functions
├── docs/               # OpenAPI specification
└── tests/              # Integration tests
```

---

## Quick Start

```bash
# Install dependencies
pnpm install

# Copy environment file
cp .env.example .env

# Start development server
pnpm dev

# Run tests
pnpm test
```

---

## Environment Variables

| Variable         | Description        | Default                                         |
| ---------------- | ------------------ | ----------------------------------------------- |
| `PORT`           | Server port        | `3000`                                          |
| `NODE_ENV`       | Environment        | `development`                                   |
| `MONGO_URI`      | MongoDB connection | `mongodb://localhost:27017/expense_coverage_db` |
| `JWT_SECRET`     | JWT signing secret | `dev-secret-change-in-production`               |
| `JWT_EXPIRES_IN` | Token expiry       | `15m`                                           |

---

## API Versioning Strategy

**Approach:** URL-based versioning (`/api/v1/`)

```
/api/v1/auth/login
/api/v1/expense-coverage-requests
```

**Why URL-based?**

- Explicit and visible in request URL
- Easy to route and maintain
- Clear deprecation path

**Deprecation Flow:**

1. Release `/api/v2/` with breaking changes
2. Add `Deprecation` header to `/api/v1/` responses
3. Announce sunset date in docs
4. Remove `/api/v1/` after sunset period

---

## API Endpoints

### Authentication

| Method | Endpoint                | Description       | Auth     |
| ------ | ----------------------- | ----------------- | -------- |
| POST   | `/api/v1/auth/register` | Register new user | Public   |
| POST   | `/api/v1/auth/login`    | Get JWT token     | Public   |
| GET    | `/api/v1/auth/me`       | Get current user  | Required |

### Expense Coverage Requests

| Method | Endpoint                                | Description     | Auth           |
| ------ | --------------------------------------- | --------------- | -------------- |
| POST   | `/api/v1/expense-coverage-requests`     | Create request  | Required       |
| GET    | `/api/v1/expense-coverage-requests`     | List requests   | Required       |
| GET    | `/api/v1/expense-coverage-requests/:id` | Get by ID       | Required       |
| PATCH  | `/api/v1/expense-coverage-requests/:id` | Update draft    | Owner          |
| POST   | `/:id/submit`                           | Submit draft    | Owner          |
| POST   | `/:id/return`                           | Return request  | Manager/HR/CEO |
| POST   | `/:id/approve`                          | Approve request | Manager        |
| POST   | `/:id/pay`                              | Mark as paid    | Accountant     |

### Health

| Method | Endpoint  | Description         |
| ------ | --------- | ------------------- |
| GET    | `/health` | Server health check |

---

## Response Format

### Success Response

```json
{
  "data": { ... },
  "meta": {
    "requestId": "uuid",
    "timestamp": "2024-01-01T12:00:00.000Z"
  },
  "error": null
}
```

### Error Response

```json
{
  "data": null,
  "meta": {
    "requestId": "uuid",
    "timestamp": "2024-01-01T12:00:00.000Z"
  },
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable message"
  }
}
```

### Validation Error

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [{ "field": "email", "message": "Invalid email format" }]
  }
}
```

---

## Architecture

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Routes    │ ──▶ │ Controllers │ ──▶ │  Services   │ ──▶ │ Repositories│
└─────────────┘     └─────────────┘     └─────────────┘     └─────────────┘
       │                   │                   │                   │
   Middleware         HTTP Layer          Business          Data Access
   (auth, validate)   (req/res)           Logic             (Mongoose)
```

**Separation of Concerns:**

- **Routes:** URL mapping, middleware chain
- **Controllers:** HTTP handling only (thin layer)
- **Services:** Business logic, validation rules
- **Repositories:** Database queries

---

## Status Workflow

```
draft ──▶ submitted ──▶ approved ──▶ paid
              │
              └──▶ returned ──▶ (edit) ──▶ draft
```

| Role          | Allowed Actions    |
| ------------- | ------------------ |
| Employee      | submit (own draft) |
| Manager       | approve, return    |
| Head HR / CEO | return             |
| Accountant    | pay                |

---

## API Documentation

Visit http://localhost:3000/docs for interactive Swagger UI.

---

## License

MIT
