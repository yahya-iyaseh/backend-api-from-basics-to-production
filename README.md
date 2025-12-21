# Expense Coverage API

Backend Training Project - A Node.js/Express/MongoDB API for managing expense coverage requests.

## Tech Stack

- **Runtime:** Node.js (ES Modules)
- **Framework:** Express.js
- **Database:** MongoDB with Mongoose
- **Documentation:** OpenAPI 3.0 with Swagger UI
- **Testing:** Jest + Supertest
- **Linting:** ESLint + Prettier

## Project Structure

```
src/
├── app.js              # Express app configuration
├── server.js           # Server entry point
├── config/             # Configuration (env, database)
├── controllers/        # Route handlers (thin, delegate to services)
├── services/           # Business logic layer
├── repositories/       # Data access layer (mongoose operations)
├── middlewares/        # Express middleware
├── routes/             # Route definitions
├── utils/              # Helper functions
├── docs/               # OpenAPI specification
└── tests/              # Test files
```

## Getting Started

### Prerequisites

- Node.js >= 18.x
- MongoDB (local or remote)

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy environment file:
   ```bash
   cp .env.example .env
   ```
4. Update `.env` with your configuration:
   ```
   PORT=3000
   NODE_ENV=development
   MONGO_URI=mongodb://localhost:27017/expense_coverage_db
   ```

### Running the Server

**Development mode (with hot reload):**

```bash
npm run dev
```

**Production mode:**

```bash
npm start
```

### Running Tests

```bash
npm test
```

### Linting & Formatting

```bash
# Check for lint errors
npm run lint

# Auto-fix lint errors
npm run lint:fix

# Format code with Prettier
npm run format
```

## API Documentation

Once the server is running, visit:

- **Swagger UI:** http://localhost:3000/docs

## API Endpoints

### Health Check

| Method | Endpoint  | Description         |
| ------ | --------- | ------------------- |
| GET    | `/health` | Server health check |

### Response Format

All API responses follow a consistent envelope:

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

Error responses:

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

## API Conventions

### Pagination

List endpoints support pagination with `page` and `limit` query parameters:

```bash
# Get page 2 with 25 items per page
GET /api/v1/items?page=2&limit=25
```

- `page`: 1-indexed page number (default: 1)
- `limit`: Items per page (default: 10, max: 100)

Response includes pagination metadata:

```json
{
  "data": [...],
  "meta": {
    "requestId": "uuid",
    "timestamp": "2024-01-01T12:00:00.000Z",
    "pagination": {
      "page": 2,
      "limit": 25,
      "totalItems": 100,
      "totalPages": 4,
      "hasNextPage": true,
      "hasPrevPage": true
    }
  },
  "error": null
}
```

### Sorting

Use the `sort` parameter with field names. Prefix with `-` for descending order:

```bash
# Sort by createdAt ascending
GET /api/v1/items?sort=createdAt

# Sort by createdAt descending
GET /api/v1/items?sort=-createdAt

# Multiple sort fields
GET /api/v1/items?sort=status,-createdAt
```

> **Note:** Only allowlisted fields can be sorted. Attempting to sort by unauthorized fields returns a 400 error.

### Filtering

Use `filter[field]=value` format:

```bash
# Filter by status
GET /api/v1/items?filter[status]=active

# Multiple filters
GET /api/v1/items?filter[status]=active&filter[type]=expense
```

> **Note:** Only allowlisted fields can be filtered. Attempting to filter by unauthorized fields returns a 400 error.

### Combining Parameters

All query parameters can be combined:

```bash
GET /api/v1/items?page=1&limit=20&sort=-createdAt&filter[status]=active
```

## Architecture

This project follows the **Controller-Service-Repository** pattern:

- **Controllers:** Handle HTTP requests/responses, validate input, delegate to services
- **Services:** Contain business logic, orchestrate operations
- **Repositories:** Handle database operations (Mongoose queries)

## License

MIT
