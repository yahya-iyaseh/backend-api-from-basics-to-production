/**
 * Minimal request logger middleware.
 * Logs incoming requests with method, path, and requestId.
 */
const requestLoggerMiddleware = (req, _res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.originalUrl} - requestId: ${req.requestId}`);
  next();
};

export default requestLoggerMiddleware;
