/**
 * Query parsing utilities for list endpoints.
 * These are pure, framework-agnostic functions for parsing pagination, sorting, and filtering.
 */

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

// ─────────────────────────────────────────────────────────────────────────────
// Pagination
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Parse pagination parameters from query string.
 * 
 * @param {object} query - Express query object (req.query)
 * @param {object} options - Optional configuration
 * @param {number} options.defaultLimit - Default items per page (default: 10)
 * @param {number} options.maxLimit - Maximum allowed limit (default: 100)
 * @returns {{ page: number, limit: number, skip: number }} Parsed pagination
 * @throws {Error} If page or limit are invalid
 * 
 * @example
 * parsePagination({ page: '2', limit: '25' })
 * // Returns: { page: 2, limit: 25, skip: 25 }
 */
export const parsePagination = (query = {}, options = {}) => {
  const { defaultLimit = DEFAULT_LIMIT, maxLimit = MAX_LIMIT } = options;

  // Parse page (1-indexed)
  let page = parseInt(query.page, 10);
  if (isNaN(page) || page < 1) {
    if (query.page !== undefined && query.page !== '') {
      throw createValidationError('page', 'Page must be a positive integer');
    }
    page = DEFAULT_PAGE;
  }

  // Parse limit with cap
  let limit = parseInt(query.limit, 10);
  if (isNaN(limit) || limit < 1) {
    if (query.limit !== undefined && query.limit !== '') {
      throw createValidationError('limit', 'Limit must be a positive integer');
    }
    limit = defaultLimit;
  }

  // Enforce maximum limit to prevent abuse
  if (limit > maxLimit) {
    limit = maxLimit;
  }

  // Calculate skip for MongoDB
  const skip = (page - 1) * limit;

  return { page, limit, skip };
};

// ─────────────────────────────────────────────────────────────────────────────
// Sorting
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Parse sort parameter from query string.
 * Supports format: sort=field (ascending) or sort=-field (descending)
 * Multiple fields: sort=field1,-field2
 * 
 * @param {object} query - Express query object (req.query)
 * @param {string[]} allowedFields - Fields that are allowed to be sorted
 * @returns {object} MongoDB-compatible sort object
 * @throws {Error} If sort field is not in allowedFields
 * 
 * @example
 * parseSort({ sort: '-createdAt,name' }, ['createdAt', 'name'])
 * // Returns: { createdAt: -1, name: 1 }
 */
export const parseSort = (query = {}, allowedFields = []) => {
  if (!query.sort || typeof query.sort !== 'string') {
    return {}; // No sorting, return empty object
  }

  const sortFields = query.sort.split(',').map((field) => field.trim());
  const sortObject = {};

  for (const field of sortFields) {
    if (!field) continue;

    // Check for descending prefix
    const isDescending = field.startsWith('-');
    const fieldName = isDescending ? field.slice(1) : field;

    // Validate against allowlist
    if (!allowedFields.includes(fieldName)) {
      throw createValidationError(
        'sort',
        `Invalid sort field: "${fieldName}". Allowed fields: ${allowedFields.join(', ')}`
      );
    }

    sortObject[fieldName] = isDescending ? -1 : 1;
  }

  return sortObject;
};

// ─────────────────────────────────────────────────────────────────────────────
// Filtering
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Parse filter parameters from query string.
 * Supports format: filter[fieldName]=value
 * 
 * @param {object} query - Express query object (req.query)
 * @param {string[]} allowedFields - Fields that are allowed to be filtered
 * @returns {object} Parsed filters as key-value pairs
 * @throws {Error} If filter field is not in allowedFields
 * 
 * @example
 * parseFilters({ 'filter[status]': 'active', 'filter[type]': 'expense' }, ['status', 'type'])
 * // Returns: { status: 'active', type: 'expense' }
 */
export const parseFilters = (query = {}, allowedFields = []) => {
  const filters = {};

  // Handle filter object format (filter: { status: 'active' })
  if (query.filter && typeof query.filter === 'object') {
    for (const [field, value] of Object.entries(query.filter)) {
      if (!allowedFields.includes(field)) {
        throw createValidationError(
          'filter',
          `Invalid filter field: "${field}". Allowed fields: ${allowedFields.join(', ')}`
        );
      }
      filters[field] = value;
    }
    return filters;
  }

  // Handle flat format (filter[status]=active parsed by express)
  for (const [key, value] of Object.entries(query)) {
    const match = key.match(/^filter\[(.+)\]$/);
    if (match) {
      const field = match[1];
      if (!allowedFields.includes(field)) {
        throw createValidationError(
          'filter',
          `Invalid filter field: "${field}". Allowed fields: ${allowedFields.join(', ')}`
        );
      }
      filters[field] = value;
    }
  }

  return filters;
};

// ─────────────────────────────────────────────────────────────────────────────
// MongoDB Query Builder
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Build a MongoDB query object from parsed filters.
 * Handles common filter patterns and type conversions.
 * 
 * @param {object} filters - Parsed filters from parseFilters
 * @param {object} fieldTypes - Optional field type definitions for conversion
 * @returns {object} MongoDB-compatible query object
 * 
 * @example
 * buildMongoQuery({ status: 'active', amount: '100' }, { amount: 'number' })
 * // Returns: { status: 'active', amount: 100 }
 */
export const buildMongoQuery = (filters = {}, fieldTypes = {}) => {
  const query = {};

  for (const [field, value] of Object.entries(filters)) {
    // Skip empty values
    if (value === undefined || value === null || value === '') {
      continue;
    }

    // Apply type conversion if specified
    const type = fieldTypes[field];

    switch (type) {
      case 'number':
        query[field] = Number(value);
        break;
      case 'boolean':
        query[field] = value === 'true' || value === true;
        break;
      case 'date':
        query[field] = new Date(value);
        break;
      case 'objectId':
        // Keep as string - Mongoose will convert
        query[field] = value;
        break;
      case 'array':
        // Support comma-separated values for array matching
        query[field] = { $in: value.split(',').map((v) => v.trim()) };
        break;
      default:
        // String by default, support partial match with regex
        query[field] = value;
    }
  }

  return query;
};

// ─────────────────────────────────────────────────────────────────────────────
// Pagination Metadata
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Build pagination metadata for list responses.
 * 
 * @param {number} page - Current page
 * @param {number} limit - Items per page
 * @param {number} totalItems - Total number of items
 * @returns {object} Pagination metadata
 */
export const buildPaginationMeta = (page, limit, totalItems) => {
  const totalPages = Math.ceil(totalItems / limit);

  return {
    page,
    limit,
    totalItems,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
};

// ─────────────────────────────────────────────────────────────────────────────
// Error Helpers
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Create a validation error object for query parsing errors.
 * These errors should result in 400 Bad Request responses.
 */
const createValidationError = (field, message) => {
  const error = new Error(message);
  error.statusCode = 400;
  error.code = 'VALIDATION_ERROR';
  error.field = field;
  return error;
};
