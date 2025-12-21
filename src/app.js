import express from 'express';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yamljs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

import routes from './routes/index.js';
import {
  requestIdMiddleware,
  requestLoggerMiddleware,
  notFoundMiddleware,
  errorHandlerMiddleware,
} from './middlewares/index.js';

// Get directory name for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load OpenAPI specification
const swaggerDocument = YAML.load(join(__dirname, 'docs', 'openapi.yaml'));

/**
 * Express application factory.
 * Creates and configures the Express app with all middleware and routes.
 */
const createApp = () => {
  const app = express();

  // ─────────────────────────────────────────────────────────────────────────────
  // Core Middleware
  // ─────────────────────────────────────────────────────────────────────────────

  // Parse JSON request bodies
  app.use(express.json());

  // Parse URL-encoded request bodies
  app.use(express.urlencoded({ extended: true }));

  // ─────────────────────────────────────────────────────────────────────────────
  // Custom Middleware
  // ─────────────────────────────────────────────────────────────────────────────

  // Attach unique request ID for correlation
  app.use(requestIdMiddleware);

  // Log incoming requests
  app.use(requestLoggerMiddleware);

  // ─────────────────────────────────────────────────────────────────────────────
  // API Documentation
  // ─────────────────────────────────────────────────────────────────────────────

  // Swagger UI for API documentation
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

  // ─────────────────────────────────────────────────────────────────────────────
  // Routes
  // ─────────────────────────────────────────────────────────────────────────────

  app.use(routes);

  // ─────────────────────────────────────────────────────────────────────────────
  // Error Handling
  // ─────────────────────────────────────────────────────────────────────────────

  // 404 handler for undefined routes
  app.use(notFoundMiddleware);

  // Global error handler (must be last)
  app.use(errorHandlerMiddleware);

  return app;
};

export default createApp;
