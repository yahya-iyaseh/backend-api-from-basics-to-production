import { authService } from '../services/index.js';
import { userRepository } from '../repositories/index.js';

/**
 * Authentication middleware.
 * Validates JWT token and attaches user to request.
 */

/**
 * Require authentication middleware.
 * Validates Bearer token and attaches req.user with decoded payload.
 */
export const requireAuth = async (req, res, next) => {
  try {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      const error = new Error('No token provided');
      error.statusCode = 401;
      error.code = 'AUTHENTICATION_ERROR';
      throw error;
    }

    const token = authHeader.split(' ')[1];

    // Verify token
    const decoded = authService.verifyToken(token);

    // Optionally load user from database for fresh data
    const user = await userRepository.findById(decoded.sub);
    if (!user) {
      const error = new Error('User not found');
      error.statusCode = 401;
      error.code = 'AUTHENTICATION_ERROR';
      throw error;
    }

    // Attach user info to request
    req.user = {
      id: decoded.sub,
      role: decoded.role,
      // Include fresh user data if needed
      name: user.name,
      email: user.email,
    };

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Require specific roles middleware.
 * Must be used after requireAuth.
 * @param {...string} roles - Allowed roles
 * @returns {Function} Middleware function
 */
export const requireRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      const error = new Error('Authentication required');
      error.statusCode = 401;
      error.code = 'AUTHENTICATION_ERROR';
      return next(error);
    }

    if (!roles.includes(req.user.role)) {
      const error = new Error('Insufficient permissions');
      error.statusCode = 403;
      error.code = 'AUTHORIZATION_ERROR';
      return next(error);
    }

    next();
  };
};
