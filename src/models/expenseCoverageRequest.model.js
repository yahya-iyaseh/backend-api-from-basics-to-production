import mongoose from 'mongoose';

const { Schema } = mongoose;

// ─────────────────────────────────────────────────────────────────────────────
// Subdocument Schemas
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Attachment schema for file uploads
 */
const attachmentSchema = new Schema(
  {
    filename: {
      type: String,
      required: true,
    },
    path: {
      type: String,
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

/**
 * Expense item schema (embedded in request)
 */
const itemSchema = new Schema(
  {
    statement: {
      type: String,
      required: true,
      trim: true,
    },
    invoiceNumber: {
      type: String,
      trim: true,
    },
    invoiceDate: {
      type: Date,
      required: true,
    },
    invoiceType: {
      type: String,
      required: true,
      trim: true,
    },
    supplier: {
      type: String,
      required: true,
      trim: true,
    },
    amountILS: {
      type: Number,
      required: true,
      min: 0,
    },
    attachments: [attachmentSchema],
  },
  { _id: true }
);

/**
 * Note schema for tracking comments/feedback
 */
const noteSchema = new Schema(
  {
    by: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    note: {
      type: String,
      required: true,
      trim: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

// ─────────────────────────────────────────────────────────────────────────────
// Main Schema
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Status values for expense coverage requests
 */
export const REQUEST_STATUS = {
  DRAFT: 'draft',
  SUBMITTED: 'submitted',
  RETURNED: 'returned',
  APPROVED: 'approved',
  PAID: 'paid',
};

const expenseCoverageRequestSchema = new Schema(
  {
    employeeId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    projectId: {
      type: Schema.Types.ObjectId,
      required: true,
    },
    totalAmountILS: {
      type: Number,
      required: true,
      min: 0,
    },
    totalAmountILSText: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: Object.values(REQUEST_STATUS),
      default: REQUEST_STATUS.DRAFT,
      index: true,
    },
    notes: [noteSchema],
    items: {
      type: [itemSchema],
      validate: {
        validator: function (items) {
          return items && items.length > 0;
        },
        message: 'At least one item is required',
      },
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt
  }
);

// ─────────────────────────────────────────────────────────────────────────────
// Indexes
// ─────────────────────────────────────────────────────────────────────────────

// Compound index for common queries
expenseCoverageRequestSchema.index({ employeeId: 1, status: 1 });
expenseCoverageRequestSchema.index({ createdAt: -1 });

// ─────────────────────────────────────────────────────────────────────────────
// Model Export
// ─────────────────────────────────────────────────────────────────────────────

const ExpenseCoverageRequest = mongoose.model(
  'ExpenseCoverageRequest',
  expenseCoverageRequestSchema
);

export default ExpenseCoverageRequest;
