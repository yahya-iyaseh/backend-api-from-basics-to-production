import { validationResult } from 'express-validator';

/**
 * Middleware to handle validation errors from express-validator.
 * Formats errors into our standard error envelope.
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));

    return res.status(400).json({
      data: null,
      meta: {
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
      },
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: formattedErrors,
      },
    });
  }

  next();
};

export default validate;
