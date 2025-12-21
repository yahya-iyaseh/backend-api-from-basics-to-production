import { User } from '../models/index.js';

/**
 * Repository for User data access.
 */

/**
 * Create a new user.
 * @param {object} data - User data (name, email, passwordHash, role)
 * @returns {Promise<object>} Created user document
 */
export const create = async (data) => {
  const user = new User(data);
  return user.save();
};

/**
 * Find user by email.
 * @param {string} email - User email
 * @param {boolean} includePassword - Whether to include passwordHash
 * @returns {Promise<object|null>} User document or null
 */
export const findByEmail = async (email, includePassword = false) => {
  const query = User.findOne({ email: email.toLowerCase() });
  if (includePassword) {
    query.select('+passwordHash');
  }
  return query;
};

/**
 * Find user by ID.
 * @param {string} id - User ID
 * @returns {Promise<object|null>} User document or null
 */
export const findById = async (id) => {
  return User.findById(id);
};

/**
 * Check if email is already taken.
 * @param {string} email - Email to check
 * @returns {Promise<boolean>} True if email exists
 */
export const emailExists = async (email) => {
  const user = await User.findOne({ email: email.toLowerCase() });
  return !!user;
};
