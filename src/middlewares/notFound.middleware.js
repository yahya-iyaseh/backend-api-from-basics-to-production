import { fail } from '../utils/responseHelpers.js';

/**
 * 404 Not Found handler for undefined routes.
 * This middleware should be registered after all other routes.
 */
const notFoundMiddleware = (req, res, _next) => {
  return fail(res, `Route ${req.method} ${req.originalUrl} not found`, 404, 'NOT_FOUND');
};

export default notFoundMiddleware;
