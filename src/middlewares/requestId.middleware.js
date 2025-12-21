import { v4 as uuidv4 } from 'uuid';

/**
 * Middleware to attach a unique request ID to each incoming request.
 * This ID can be used for request correlation in logs and responses.
 */
const requestIdMiddleware = (req, _res, next) => {
  // Use existing X-Request-ID header if provided, otherwise generate a new one
  req.requestId = req.headers['x-request-id'] || uuidv4();
  next();
};

export default requestIdMiddleware;
