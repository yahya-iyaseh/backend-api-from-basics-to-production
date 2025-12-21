/**
 * Response helper utilities for consistent API responses.
 * All endpoints should use these helpers to ensure uniform response format.
 */

/**
 * Send a successful response with data.
 * @param {object} res - Express response object
 * @param {object|array|null} data - The response data
 * @param {object} meta - Additional metadata (requestId, timestamp, pagination, etc.)
 * @param {number} statusCode - HTTP status code (default: 200)
 */
export const success = (res, data = null, meta = {}, statusCode = 200) => {
  const response = {
    data,
    meta: {
      requestId: res.req.requestId || null,
      timestamp: new Date().toISOString(),
      ...meta,
    },
    error: null,
  };

  return res.status(statusCode).json(response);
};

/**
 * Send an error response.
 * @param {object} res - Express response object
 * @param {string} message - Error message
 * @param {number} statusCode - HTTP status code (default: 500)
 * @param {string} code - Error code for programmatic handling
 * @param {object} details - Additional error details (only in development)
 */
export const fail = (res, message, statusCode = 500, code = 'INTERNAL_ERROR', details = null) => {
  const response = {
    data: null,
    meta: {
      requestId: res.req.requestId || null,
      timestamp: new Date().toISOString(),
    },
    error: {
      code,
      message,
      ...(details && process.env.NODE_ENV !== 'production' ? { details } : {}),
    },
  };

  return res.status(statusCode).json(response);
};
