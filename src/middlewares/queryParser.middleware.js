import {
  parsePagination,
  parseSort,
  parseFilters,
  buildMongoQuery,
} from '../utils/queryParser.js';

/**
 * Factory function to create query parser middleware.
 * Parses pagination, sorting, and filtering from query string and attaches to request.
 * 
 * @param {object} options - Configuration options
 * @param {string[]} options.allowedSortFields - Fields allowed for sorting
 * @param {string[]} options.allowedFilterFields - Fields allowed for filtering
 * @param {object} options.filterFieldTypes - Type definitions for filter fields
 * @param {number} options.defaultLimit - Default items per page
 * @param {number} options.maxLimit - Maximum items per page
 * @returns {Function} Express middleware
 * 
 * @example
 * router.get('/items', 
 *   queryParserMiddleware({
 *     allowedSortFields: ['createdAt', 'name'],
 *     allowedFilterFields: ['status', 'type'],
 *     filterFieldTypes: { amount: 'number' }
 *   }),
 *   controller.list
 * );
 */
const queryParserMiddleware = (options = {}) => {
  const {
    allowedSortFields = [],
    allowedFilterFields = [],
    filterFieldTypes = {},
    defaultLimit,
    maxLimit,
  } = options;

  return (req, _res, next) => {
    try {
      // Parse pagination
      req.pagination = parsePagination(req.query, { defaultLimit, maxLimit });

      // Parse sorting (only if allowedSortFields provided)
      req.sort = allowedSortFields.length > 0
        ? parseSort(req.query, allowedSortFields)
        : {};

      // Parse filters (only if allowedFilterFields provided)
      req.filters = allowedFilterFields.length > 0
        ? parseFilters(req.query, allowedFilterFields)
        : {};

      // Build MongoDB query from filters
      req.mongoQuery = buildMongoQuery(req.filters, filterFieldTypes);

      next();
    } catch (error) {
      // Pass validation errors to error handler
      next(error);
    }
  };
};

export default queryParserMiddleware;
