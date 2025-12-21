import config from '../config/index.js';

/**
 * Global error handler middleware.
 * Catches all errors and returns a consistent error response.
 * Stack traces are only included in development mode.
 */
const errorHandlerMiddleware = (err, req, res, _next) => {
  // Log error for debugging
  console.error(`[ERROR] ${err.message}`, {
    requestId: req.requestId,
    stack: err.stack,
  });

  // Determine status code (default to 500 for unhandled errors)
  const statusCode = err.statusCode || err.status || 500;

  // Build error response
  const response = {
    data: null,
    meta: {
      requestId: req.requestId || null,
      timestamp: new Date().toISOString(),
    },
    error: {
      code: err.code || 'INTERNAL_ERROR',
      message: statusCode === 500 ? 'An unexpected error occurred' : err.message,
      // Only include stack trace in development
      ...(config.isDevelopment && { stack: err.stack }),
    },
  };

  return res.status(statusCode).json(response);
};

export default errorHandlerMiddleware;
