import { body } from 'express-validator';

/**
 * Validation rules for expense coverage request endpoints.
 */

/**
 * Validation for POST /api/v1/expense-coverage-requests (create)
 */
export const createValidation = [
  body('projectId')
    .trim()
    .notEmpty()
    .withMessage('Project ID is required')
    .isMongoId()
    .withMessage('Invalid project ID format'),

  body('totalAmountILS')
    .notEmpty()
    .withMessage('Total amount is required')
    .isFloat({ min: 0 })
    .withMessage('Total amount must be a positive number'),

  body('totalAmountILSText')
    .trim()
    .notEmpty()
    .withMessage('Total amount in text is required'),

  body('items')
    .isArray({ min: 1 })
    .withMessage('At least one item is required'),

  body('items.*.statement')
    .trim()
    .notEmpty()
    .withMessage('Item statement is required'),

  body('items.*.invoiceDate')
    .notEmpty()
    .withMessage('Invoice date is required')
    .isISO8601()
    .withMessage('Invalid invoice date format'),

  body('items.*.invoiceType')
    .trim()
    .notEmpty()
    .withMessage('Invoice type is required'),

  body('items.*.supplier')
    .trim()
    .notEmpty()
    .withMessage('Supplier is required'),

  body('items.*.amountILS')
    .notEmpty()
    .withMessage('Item amount is required')
    .isFloat({ min: 0 })
    .withMessage('Item amount must be a positive number'),

  body('items.*.invoiceNumber')
    .optional()
    .trim(),

  body('items.*.attachments')
    .optional()
    .isArray()
    .withMessage('Attachments must be an array'),
];

/**
 * Validation for PATCH /api/v1/expense-coverage-requests/:id (update)
 */
export const updateValidation = [
  body('totalAmountILS')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Total amount must be a positive number'),

  body('totalAmountILSText')
    .optional()
    .trim(),

  body('items')
    .optional()
    .isArray({ min: 1 })
    .withMessage('Items must be a non-empty array'),

  body('items.*.statement')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Item statement cannot be empty'),

  body('items.*.invoiceDate')
    .optional()
    .isISO8601()
    .withMessage('Invalid invoice date format'),

  body('items.*.invoiceType')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Invoice type cannot be empty'),

  body('items.*.supplier')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Supplier cannot be empty'),

  body('items.*.amountILS')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Item amount must be a positive number'),
];

/**
 * Validation for POST /api/v1/expense-coverage-requests/:id/return
 */
export const returnValidation = [
  body('note')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Note cannot exceed 1000 characters'),
];
