import { Router } from 'express';
import * as controller from '../controllers/expenseCoverageRequest.controller.js';
import { queryParserMiddleware, requireAuth, validate } from '../middlewares/index.js';
import { expenseCoverageRequestService } from '../services/index.js';
import {
  createValidation,
  updateValidation,
  returnValidation,
} from '../validators/index.js';

const router = Router();

// Get query configuration from service
const queryConfig = expenseCoverageRequestService.getQueryConfig();

// All routes require authentication
router.use(requireAuth);

/**
 * @route   POST /api/v1/expense-coverage-requests
 * @desc    Create a new expense coverage request
 * @access  Private
 */
router.post('/', createValidation, validate, controller.create);

/**
 * @route   GET /api/v1/expense-coverage-requests
 * @desc    List expense coverage requests with pagination/filter/sort
 * @access  Private (filtered by role)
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
 * @access  Private (owner or authorized roles)
 */
router.get('/:id', controller.getById);

/**
 * @route   PATCH /api/v1/expense-coverage-requests/:id
 * @desc    Update an expense coverage request (draft only)
 * @access  Private (owner only)
 */
router.patch('/:id', updateValidation, validate, controller.update);

/**
 * @route   POST /api/v1/expense-coverage-requests/:id/submit
 * @desc    Submit a draft expense coverage request
 * @access  Private (owner only)
 */
router.post('/:id/submit', controller.submit);

/**
 * @route   POST /api/v1/expense-coverage-requests/:id/return
 * @desc    Return a submitted request with a note
 * @access  Private (manager, head_hr, ceo)
 */
router.post('/:id/return', returnValidation, validate, controller.returnRequest);

/**
 * @route   POST /api/v1/expense-coverage-requests/:id/approve
 * @desc    Approve a submitted request
 * @access  Private (manager only)
 */
router.post('/:id/approve', controller.approve);

/**
 * @route   POST /api/v1/expense-coverage-requests/:id/pay
 * @desc    Mark an approved request as paid
 * @access  Private (accountant only)
 */
router.post('/:id/pay', controller.pay);

export default router;
