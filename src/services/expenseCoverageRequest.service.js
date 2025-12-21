import { expenseCoverageRequestRepository } from '../repositories/index.js';
import { REQUEST_STATUS } from '../models/index.js';

/**
 * Service layer for ExpenseCoverageRequest business logic.
 * All validation and business rules are enforced here.
 */

// ─────────────────────────────────────────────────────────────────────────────
// Validation Helpers
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Validate that totalAmountILS matches sum of item amounts.
 * @param {number} totalAmountILS - Declared total
 * @param {array} items - Array of items
 * @throws {Error} If amounts don't match
 */
const validateTotalAmount = (totalAmountILS, items) => {
  const sumOfItems = items.reduce((sum, item) => sum + (item.amountILS || 0), 0);
  const tolerance = 0.01;

  if (Math.abs(totalAmountILS - sumOfItems) > tolerance) {
    const error = new Error(
      `Total amount (${totalAmountILS}) does not match sum of items (${sumOfItems})`
    );
    error.statusCode = 400;
    error.code = 'VALIDATION_ERROR';
    throw error;
  }
};

/**
 * Validate that no invoice date is in the future.
 * @param {array} items - Array of items
 * @throws {Error} If any invoice date is in the future
 */
const validateInvoiceDates = (items) => {
  const now = new Date();

  for (const item of items) {
    const invoiceDate = new Date(item.invoiceDate);
    if (invoiceDate > now) {
      const error = new Error(
        `Invoice date ${invoiceDate.toISOString()} cannot be in the future`
      );
      error.statusCode = 400;
      error.code = 'VALIDATION_ERROR';
      throw error;
    }
  }
};

/**
 * Validate that request is in draft status for editing.
 * @param {object} request - Request document
 * @throws {Error} If request is not in draft status
 */
const validateDraftStatus = (request) => {
  if (request.status !== REQUEST_STATUS.DRAFT) {
    const error = new Error(
      `Request cannot be modified. Current status: ${request.status}. Only draft requests can be edited.`
    );
    error.statusCode = 400;
    error.code = 'INVALID_STATUS';
    throw error;
  }
};

/**
 * Create a not found error.
 * @param {string} id - Request ID
 * @returns {Error} Not found error
 */
const notFoundError = (id) => {
  const error = new Error(`Expense coverage request not found: ${id}`);
  error.statusCode = 404;
  error.code = 'NOT_FOUND';
  return error;
};

// ─────────────────────────────────────────────────────────────────────────────
// Service Methods
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Create a new expense coverage request.
 * Request is created with 'draft' status.
 * @param {object} data - Request data
 * @returns {Promise<object>} Created request
 */
export const createRequest = async (data) => {
  // Validate amounts match
  validateTotalAmount(data.totalAmountILS, data.items);

  // Validate invoice dates
  validateInvoiceDates(data.items);

  // Force draft status on creation
  const requestData = {
    ...data,
    status: REQUEST_STATUS.DRAFT,
  };

  return expenseCoverageRequestRepository.create(requestData);
};

/**
 * Get a request by ID.
 * @param {string} id - Request ID
 * @returns {Promise<object>} Request document
 * @throws {Error} If request not found
 */
export const getRequestById = async (id) => {
  const request = await expenseCoverageRequestRepository.findById(id);

  if (!request) {
    throw notFoundError(id);
  }

  return request;
};

/**
 * List requests with pagination, sorting, and filtering.
 * @param {object} query - MongoDB query object
 * @param {object} sort - Sort object
 * @param {object} pagination - { skip, limit }
 * @returns {Promise<object>} { items, totalCount }
 */
export const listRequests = async (query = {}, sort = { createdAt: -1 }, pagination = {}) => {
  const { skip = 0, limit = 10 } = pagination;

  const [items, totalCount] = await Promise.all([
    expenseCoverageRequestRepository.findAll(query, sort, skip, limit),
    expenseCoverageRequestRepository.countDocuments(query),
  ]);

  return { items, totalCount };
};

/**
 * Update a request (only allowed for draft status).
 * @param {string} id - Request ID
 * @param {object} data - Update data
 * @returns {Promise<object>} Updated request
 */
export const updateRequest = async (id, data) => {
  // Get existing request
  const existingRequest = await getRequestById(id);

  // Validate request is in draft status
  validateDraftStatus(existingRequest);

  // If items or totalAmountILS are being updated, validate them
  const items = data.items || existingRequest.items;
  const totalAmountILS = data.totalAmountILS ?? existingRequest.totalAmountILS;

  if (data.items || data.totalAmountILS !== undefined) {
    validateTotalAmount(totalAmountILS, items);
  }

  if (data.items) {
    validateInvoiceDates(data.items);
  }

  // Prevent status change via update (use submitRequest instead)
  const { status: _ignoredStatus, ...updateData } = data;

  const updated = await expenseCoverageRequestRepository.update(id, updateData);

  if (!updated) {
    throw notFoundError(id);
  }

  return updated;
};

/**
 * Submit a draft request (transition: draft → submitted).
 * @param {string} id - Request ID
 * @returns {Promise<object>} Updated request
 */
export const submitRequest = async (id) => {
  // Get existing request
  const request = await getRequestById(id);

  // Validate request is in draft status
  validateDraftStatus(request);

  // Update status to submitted
  const updated = await expenseCoverageRequestRepository.updateStatus(id, REQUEST_STATUS.SUBMITTED);

  return updated;
};

/**
 * Get allowed values for filtering and sorting.
 * Used by routes to configure query parser middleware.
 */
export const getQueryConfig = () => ({
  allowedSortFields: ['createdAt', 'updatedAt', 'status', 'totalAmountILS'],
  allowedFilterFields: ['status', 'employeeId', 'projectId'],
  filterFieldTypes: {
    totalAmountILS: 'number',
  },
});
