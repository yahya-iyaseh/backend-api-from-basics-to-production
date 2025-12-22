import { expenseCoverageRequestRepository } from '../repositories/index.js';
import { REQUEST_STATUS, USER_ROLES } from '../models/index.js';

/**
 * Service layer for ExpenseCoverageRequest business logic.
 * All validation and business rules are enforced here.
 */

// ─────────────────────────────────────────────────────────────────────────────
// Validation Helpers
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Validate that totalAmountILS matches sum of item amounts.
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
 * Validate that request is in expected status.
 */
const validateStatus = (request, expectedStatus, action) => {
  if (request.status !== expectedStatus) {
    const error = new Error(
      `Cannot ${action}. Request is in '${request.status}' status, expected '${expectedStatus}'.`
    );
    error.statusCode = 400;
    error.code = 'INVALID_STATUS';
    throw error;
  }
};

/**
 * Create a not found error.
 */
const notFoundError = (id) => {
  const error = new Error(`Expense coverage request not found: ${id}`);
  error.statusCode = 404;
  error.code = 'NOT_FOUND';
  return error;
};

/**
 * Create an authorization error.
 */
const authorizationError = (message) => {
  const error = new Error(message);
  error.statusCode = 403;
  error.code = 'AUTHORIZATION_ERROR';
  return error;
};

// ─────────────────────────────────────────────────────────────────────────────
// Authorization Helpers
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Check if user can access a request.
 * - Employees can only access their own requests
 * - Managers can access their team's requests
 * - Head HR, CEO can access all
 * - Accountants can access approved/paid requests
 */
export const canAccessRequest = (request, user) => {
  // Owner can always access
  if (request.employeeId.toString() === user.id) {
    return true;
  }

  // Head HR and CEO can access all
  if ([USER_ROLES.HEAD_HR, USER_ROLES.CEO].includes(user.role)) {
    return true;
  }

  // Accountants can access approved/paid requests
  if (user.role === USER_ROLES.ACCOUNTANT) {
    return [REQUEST_STATUS.APPROVED, REQUEST_STATUS.PAID].includes(request.status);
  }

  // Managers can access team requests (directManagerId matches)
  // For now, managers can access submitted requests for approval
  if (user.role === USER_ROLES.MANAGER) {
    return request.status === REQUEST_STATUS.SUBMITTED;
  }

  return false;
};

/**
 * Build query filter based on user role for listing.
 */
export const buildAuthorizationQuery = (user, baseQuery = {}) => {
  const query = { ...baseQuery };

  switch (user.role) {
    case USER_ROLES.HEAD_HR:
    case USER_ROLES.CEO:
      // Can see all requests
      break;

    case USER_ROLES.ACCOUNTANT:
      // Can only see approved/paid
      query.status = { $in: [REQUEST_STATUS.APPROVED, REQUEST_STATUS.PAID] };
      break;

    case USER_ROLES.MANAGER:
      // Can see own + submitted (for approval)
      query.$or = [
        { employeeId: user.id },
        { status: REQUEST_STATUS.SUBMITTED },
      ];
      break;

    default:
      // Employees can only see their own
      query.employeeId = user.id;
  }

  return query;
};

// ─────────────────────────────────────────────────────────────────────────────
// Service Methods
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Create a new expense coverage request.
 */
export const createRequest = async (data, userId) => {
  validateTotalAmount(data.totalAmountILS, data.items);
  validateInvoiceDates(data.items);

  const requestData = {
    ...data,
    employeeId: userId, // Auto-set from authenticated user
    status: REQUEST_STATUS.DRAFT,
  };

  return expenseCoverageRequestRepository.create(requestData);
};

/**
 * Get a request by ID with authorization check.
 */
export const getRequestById = async (id, user) => {
  const request = await expenseCoverageRequestRepository.findById(id);

  if (!request) {
    throw notFoundError(id);
  }

  // Check authorization
  if (user && !canAccessRequest(request, user)) {
    throw authorizationError('You do not have permission to access this request');
  }

  return request;
};

/**
 * List requests with authorization-based filtering.
 */
export const listRequests = async (query = {}, sort = { createdAt: -1 }, pagination = {}, user) => {
  const { skip = 0, limit = 10 } = pagination;

  // Build authorization query
  const authQuery = user ? buildAuthorizationQuery(user, query) : query;

  const [items, totalCount] = await Promise.all([
    expenseCoverageRequestRepository.findAll(authQuery, sort, skip, limit),
    expenseCoverageRequestRepository.countDocuments(authQuery),
  ]);

  return { items, totalCount };
};

/**
 * Update a request (only allowed for draft status by owner).
 */
export const updateRequest = async (id, data, user) => {
  const existingRequest = await getRequestById(id, user);

  // Only owner can update
  if (existingRequest.employeeId.toString() !== user.id) {
    throw authorizationError('Only the owner can update this request');
  }

  validateStatus(existingRequest, REQUEST_STATUS.DRAFT, 'update');

  const items = data.items || existingRequest.items;
  const totalAmountILS = data.totalAmountILS ?? existingRequest.totalAmountILS;

  if (data.items || data.totalAmountILS !== undefined) {
    validateTotalAmount(totalAmountILS, items);
  }

  if (data.items) {
    validateInvoiceDates(data.items);
  }

  const { status: _ignoredStatus, employeeId: _ignoredEmployee, ...updateData } = data;

  const updated = await expenseCoverageRequestRepository.update(id, updateData);

  if (!updated) {
    throw notFoundError(id);
  }

  return updated;
};

/**
 * Submit a draft request (transition: draft → submitted).
 * Only owner can submit.
 */
export const submitRequest = async (id, user) => {
  const request = await getRequestById(id, user);

  // Only owner can submit
  if (request.employeeId.toString() !== user.id) {
    throw authorizationError('Only the owner can submit this request');
  }

  validateStatus(request, REQUEST_STATUS.DRAFT, 'submit');

  return expenseCoverageRequestRepository.updateStatus(id, REQUEST_STATUS.SUBMITTED);
};

/**
 * Return a submitted request (transition: submitted → returned).
 * Only manager, head_hr, or ceo can return.
 */
export const returnRequest = async (id, user, note) => {
  const request = await expenseCoverageRequestRepository.findById(id);

  if (!request) {
    throw notFoundError(id);
  }

  // Check role permission
  const allowedRoles = [USER_ROLES.MANAGER, USER_ROLES.HEAD_HR, USER_ROLES.CEO];
  if (!allowedRoles.includes(user.role)) {
    throw authorizationError('Only managers, HR, or CEO can return requests');
  }

  validateStatus(request, REQUEST_STATUS.SUBMITTED, 'return');

  // Update status and add note
  await expenseCoverageRequestRepository.updateStatus(id, REQUEST_STATUS.RETURNED);

  if (note) {
    await expenseCoverageRequestRepository.addNote(id, {
      by: user.id,
      note: note,
    });
  }

  return expenseCoverageRequestRepository.findById(id);
};

/**
 * Approve a submitted request (transition: submitted → approved).
 * Only manager can approve.
 */
export const approveRequest = async (id, user) => {
  const request = await expenseCoverageRequestRepository.findById(id);

  if (!request) {
    throw notFoundError(id);
  }

  // Only manager can approve
  if (user.role !== USER_ROLES.MANAGER) {
    throw authorizationError('Only managers can approve requests');
  }

  // Manager cannot approve their own request
  if (request.employeeId.toString() === user.id) {
    throw authorizationError('You cannot approve your own request');
  }

  validateStatus(request, REQUEST_STATUS.SUBMITTED, 'approve');

  return expenseCoverageRequestRepository.updateStatus(id, REQUEST_STATUS.APPROVED);
};

/**
 * Mark an approved request as paid (transition: approved → paid).
 * Only accountant can mark as paid.
 */
export const markAsPaid = async (id, user) => {
  const request = await expenseCoverageRequestRepository.findById(id);

  if (!request) {
    throw notFoundError(id);
  }

  // Only accountant can mark as paid
  if (user.role !== USER_ROLES.ACCOUNTANT) {
    throw authorizationError('Only accountants can mark requests as paid');
  }

  validateStatus(request, REQUEST_STATUS.APPROVED, 'mark as paid');

  return expenseCoverageRequestRepository.updateStatus(id, REQUEST_STATUS.PAID);
};

/**
 * Get allowed values for filtering and sorting.
 */
export const getQueryConfig = () => ({
  allowedSortFields: ['createdAt', 'updatedAt', 'status', 'totalAmountILS'],
  allowedFilterFields: ['status', 'employeeId', 'projectId'],
  filterFieldTypes: {
    totalAmountILS: 'number',
  },
});
