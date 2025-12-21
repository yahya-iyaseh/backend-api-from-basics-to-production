import { ExpenseCoverageRequest } from '../models/index.js';

/**
 * Repository for ExpenseCoverageRequest data access.
 * This layer handles all database operations - no business logic here.
 */

/**
 * Create a new expense coverage request.
 * @param {object} data - Request data
 * @returns {Promise<object>} Created request document
 */
export const create = async (data) => {
  const request = new ExpenseCoverageRequest(data);
  return request.save();
};

/**
 * Find a request by ID.
 * @param {string} id - Request ID
 * @returns {Promise<object|null>} Request document or null
 */
export const findById = async (id) => {
  return ExpenseCoverageRequest.findById(id);
};

/**
 * Find all requests with pagination, sorting, and filtering.
 * @param {object} query - MongoDB query object
 * @param {object} sort - Sort object (e.g., { createdAt: -1 })
 * @param {number} skip - Number of documents to skip
 * @param {number} limit - Maximum documents to return
 * @returns {Promise<array>} Array of request documents
 */
export const findAll = async (query = {}, sort = { createdAt: -1 }, skip = 0, limit = 10) => {
  return ExpenseCoverageRequest.find(query).sort(sort).skip(skip).limit(limit);
};

/**
 * Count documents matching a query.
 * @param {object} query - MongoDB query object
 * @returns {Promise<number>} Document count
 */
export const countDocuments = async (query = {}) => {
  return ExpenseCoverageRequest.countDocuments(query);
};

/**
 * Update a request by ID.
 * @param {string} id - Request ID
 * @param {object} data - Update data
 * @returns {Promise<object|null>} Updated request document or null
 */
export const update = async (id, data) => {
  return ExpenseCoverageRequest.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  });
};

/**
 * Update only the status of a request.
 * @param {string} id - Request ID
 * @param {string} status - New status
 * @returns {Promise<object|null>} Updated request document or null
 */
export const updateStatus = async (id, status) => {
  return ExpenseCoverageRequest.findByIdAndUpdate(
    id,
    { status },
    { new: true, runValidators: true }
  );
};

/**
 * Add a note to a request.
 * @param {string} id - Request ID
 * @param {object} note - Note object { by, note }
 * @returns {Promise<object|null>} Updated request document or null
 */
export const addNote = async (id, note) => {
  return ExpenseCoverageRequest.findByIdAndUpdate(
    id,
    { $push: { notes: { ...note, createdAt: new Date() } } },
    { new: true }
  );
};

/**
 * Delete a request by ID.
 * @param {string} id - Request ID
 * @returns {Promise<object|null>} Deleted request document or null
 */
export const deleteById = async (id) => {
  return ExpenseCoverageRequest.findByIdAndDelete(id);
};
