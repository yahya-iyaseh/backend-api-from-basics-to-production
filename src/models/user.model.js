import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const { Schema } = mongoose;

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────

/**
 * User roles for authorization
 */
export const USER_ROLES = {
  EMPLOYEE: 'employee',
  MANAGER: 'manager',
  HEAD_HR: 'head_hr',
  CEO: 'ceo',
  ACCOUNTANT: 'accountant',
};

const SALT_ROUNDS = 10;

// ─────────────────────────────────────────────────────────────────────────────
// Schema
// ─────────────────────────────────────────────────────────────────────────────

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false, // Never return passwordHash by default
    },
    role: {
      type: String,
      enum: Object.values(USER_ROLES),
      default: USER_ROLES.EMPLOYEE,
    },
    directManagerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// ─────────────────────────────────────────────────────────────────────────────
// Indexes
// ─────────────────────────────────────────────────────────────────────────────

userSchema.index({ email: 1 }, { unique: true });

// ─────────────────────────────────────────────────────────────────────────────
// Pre-save Hook - Hash Password
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Hash password before saving if it was modified.
 * Note: This expects the password to be set on a virtual field 'password'
 * or directly on passwordHash. We'll use a static method for registration instead.
 */
userSchema.pre('save', async function (next) {
  // Only hash if passwordHash was modified and not already hashed
  if (!this.isModified('passwordHash')) {
    return next();
  }

  // If passwordHash looks like a plain password (not a bcrypt hash), hash it
  // bcrypt hashes start with $2a$, $2b$, or $2y$
  if (!this.passwordHash.startsWith('$2')) {
    this.passwordHash = await bcrypt.hash(this.passwordHash, SALT_ROUNDS);
  }

  next();
});

// ─────────────────────────────────────────────────────────────────────────────
// Instance Methods
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Compare candidate password with stored hash.
 * @param {string} candidatePassword - Plain text password to check
 * @returns {Promise<boolean>} True if password matches
 */
userSchema.methods.comparePassword = async function (candidatePassword) {
  // passwordHash may not be loaded due to select: false
  // Caller must explicitly select it when needed
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

// ─────────────────────────────────────────────────────────────────────────────
// Transform - Remove sensitive fields from JSON
// ─────────────────────────────────────────────────────────────────────────────

userSchema.set('toJSON', {
  transform: function (_doc, ret) {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// Model Export
// ─────────────────────────────────────────────────────────────────────────────

const User = mongoose.model('User', userSchema);

export default User;
