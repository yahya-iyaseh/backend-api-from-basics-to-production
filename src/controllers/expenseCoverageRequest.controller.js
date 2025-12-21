import { expenseCoverageRequestService } from '../services/index.js';
import { success, successList, created } from '../utils/responseHelpers.js';

/**
 * Controller for ExpenseCoverageRequest endpoints.
 * Thin layer - handles HTTP, delegates to service.
 */

/**
 * Create a new expense coverage request.
 * POST /api/v1/expense-coverage-requests
 */
export const create = async (req, res, next) => {
  try {
    const request = await expenseCoverageRequestService.createRequest(req.body);
    return created(res, request);
  } catch (error) {
    next(error);
  }
};

/**
 * List expense coverage requests with pagination.
 * GET /api/v1/expense-coverage-requests
 */
export const list = async (req, res, next) => {
  try {
    const { items, totalCount } = await expenseCoverageRequestService.listRequests(
      req.mongoQuery || {},
      req.sort || { createdAt: -1 },
      {
        skip: req.pagination?.skip || 0,
        limit: req.pagination?.limit || 10,
      }
    );

    return successList(res, items, {
      page: req.pagination?.page || 1,
      limit: req.pagination?.limit || 10,
      totalItems: totalCount,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get a single expense coverage request by ID.
 * GET /api/v1/expense-coverage-requests/:id
 */
export const getById = async (req, res, next) => {
  try {
    const request = await expenseCoverageRequestService.getRequestById(req.params.id);
    return success(res, request);
  } catch (error) {
    next(error);
  }
};

/**
 * Update an expense coverage request (draft only).
 * PATCH /api/v1/expense-coverage-requests/:id
 */
export const update = async (req, res, next) => {
  try {
    const request = await expenseCoverageRequestService.updateRequest(req.params.id, req.body);
    return success(res, request);
  } catch (error) {
    next(error);
  }
};

/**
 * Submit a draft expense coverage request.
 * POST /api/v1/expense-coverage-requests/:id/submit
 */
export const submit = async (req, res, next) => {
  try {
    const request = await expenseCoverageRequestService.submitRequest(req.params.id);
    return success(res, request);
  } catch (error) {
    next(error);
  }
};
