import { authService } from '../services/index.js';
import { success, created } from '../utils/responseHelpers.js';

/**
 * Authentication controller.
 * Handles registration and login requests.
 */

/**
 * Register a new user.
 * POST /api/v1/auth/register
 */
export const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    const result = await authService.register({ name, email, password, role });
    return created(res, result);
  } catch (error) {
    next(error);
  }
};

/**
 * Login user.
 * POST /api/v1/auth/login
 */
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const result = await authService.login({ email, password });
    return success(res, result);
  } catch (error) {
    next(error);
  }
};

/**
 * Get current user profile.
 * GET /api/v1/auth/me (requires authentication)
 */
export const me = async (req, res, next) => {
  try {
    return success(res, { user: req.user });
  } catch (error) {
    next(error);
  }
};
