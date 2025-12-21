import { Router } from 'express';
import * as controller from '../controllers/expenseCoverageRequest.controller.js';
import { queryParserMiddleware } from '../middlewares/index.js';
import { expenseCoverageRequestService } from '../services/index.js';

const router = Router();

// Get query configuration from service
const queryConfig = expenseCoverageRequestService.getQueryConfig();

/**
 * @route   POST /api/v1/expense-coverage-requests
 * @desc    Create a new expense coverage request
 * @access  Private (will require auth in P3)
 */
router.post('/', controller.create);

/**
 * @route   GET /api/v1/expense-coverage-requests
 * @desc    List expense coverage requests with pagination/filter/sort
 * @access  Private (will require auth in P3)
 */
router.get(
  '/',
  queryParserMiddleware({
    allowedSortFields: queryConfig.allowedSortFields,
    allowedFilterFields: queryConfig.allowedFilterFields,
    filterFieldTypes: queryConfig.filterFieldTypes,
  }),
  controller.list
);

/**
 * @route   GET /api/v1/expense-coverage-requests/:id
 * @desc    Get a single expense coverage request
 * @access  Private (will require auth in P3)
 */
router.get('/:id', controller.getById);

/**
 * @route   PATCH /api/v1/expense-coverage-requests/:id
 * @desc    Update an expense coverage request (draft only)
 * @access  Private (will require auth in P3)
 */
router.patch('/:id', controller.update);

/**
 * @route   POST /api/v1/expense-coverage-requests/:id/submit
 * @desc    Submit a draft expense coverage request
 * @access  Private (will require auth in P3)
 */
router.post('/:id/submit', controller.submit);

export default router;
