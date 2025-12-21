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
|--------|-----------|---------------------|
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

## Architecture

This project follows the **Controller-Service-Repository** pattern:

- **Controllers:** Handle HTTP requests/responses, validate input, delegate to services
- **Services:** Contain business logic, orchestrate operations
- **Repositories:** Handle database operations (Mongoose queries)

## License

MIT
