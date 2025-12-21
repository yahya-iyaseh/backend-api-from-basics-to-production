import jwt from 'jsonwebtoken';
import { userRepository } from '../repositories/index.js';
import { USER_ROLES } from '../models/index.js';
import config from '../config/index.js';

/**
 * Authentication service - handles registration.
 */

// ─────────────────────────────────────────────────────────────────────────────
// Validation Helpers
// ─────────────────────────────────────────────────────────────────────────────

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

/**
 * Create a validation error.
 */
const validationError = (message, field) => {
  const error = new Error(message);
  error.statusCode = 400;
  error.code = 'VALIDATION_ERROR';
  error.field = field;
  return error;
};

/**
 * Create an authentication error.
 */
const authError = (message) => {
  const error = new Error(message);
  error.statusCode = 401;
  error.code = 'AUTHENTICATION_ERROR';
  return error;
};

// ─────────────────────────────────────────────────────────────────────────────
// JWT Functions
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Generate JWT token for a user.
 * @param {object} user - User document
 * @returns {string} JWT token
 */
export const generateToken = (user) => {
  const payload = {
    sub: user._id.toString(),
    role: user.role,
  };

  return jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn,
  });
};

/**
 * Verify and decode a JWT token.
 * @param {string} token - JWT token
 * @returns {object} Decoded payload
 * @throws {Error} If token is invalid
 */
export const verifyToken = (token) => {
  try {
    return jwt.verify(token, config.jwt.secret);
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw authError('Token has expired');
    }
    throw authError('Invalid token');
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// Service Methods
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Register a new user.
 * @param {object} data - { name, email, password, role }
 * @returns {Promise<object>} { user, token }
 */
export const register = async ({ name, email, password, role }) => {
  // Validate email format
  if (!email || !EMAIL_REGEX.test(email)) {
    throw validationError('Invalid email format', 'email');
  }

  // Validate password length
  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    throw validationError(
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
      'password'
    );
  }

  // Validate role if provided
  if (role && !Object.values(USER_ROLES).includes(role)) {
    throw validationError(`Invalid role: ${role}`, 'role');
  }

  // Check if email already exists
  const emailTaken = await userRepository.emailExists(email);
  if (emailTaken) {
    throw validationError('Email already registered', 'email');
  }

  // Create user (password will be hashed by pre-save hook)
  const user = await userRepository.create({
    name,
    email,
    passwordHash: password, // Will be hashed by pre-save hook
    role: role || USER_ROLES.EMPLOYEE,
  });

  // Generate token
  const token = generateToken(user);

  return { user, token };
};

/**
 * Login a user.
 * @param {object} data - { email, password }
 * @returns {Promise<object>} { user, token }
 */
export const login = async ({ email, password }) => {
  // Validate inputs
  if (!email || !password) {
    throw validationError('Email and password are required', 'email');
  }

  // Find user with password
  const user = await userRepository.findByEmail(email, true);
  if (!user) {
    throw authError('Invalid email or password');
  }

  // Check password
  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw authError('Invalid email or password');
  }

  // Generate token
  const token = generateToken(user);

  // Remove password from response
  const userResponse = user.toJSON();

  return { user: userResponse, token };
};
