import { Router } from 'express';
import * as controller from '../controllers/auth.controller.js';
import { requireAuth, validate } from '../middlewares/index.js';
import { registerValidation, loginValidation } from '../validators/index.js';

const router = Router();

/**
 * @route   POST /api/v1/auth/register
 * @desc    Register a new user
 * @access  Public
 */
router.post('/register', registerValidation, validate, controller.register);

/**
 * @route   POST /api/v1/auth/login
 * @desc    Login user and get token
 * @access  Public
 */
router.post('/login', loginValidation, validate, controller.login);

/**
 * @route   GET /api/v1/auth/me
 * @desc    Get current user profile
 * @access  Private
 */
router.get('/me', requireAuth, controller.me);

export default router;
