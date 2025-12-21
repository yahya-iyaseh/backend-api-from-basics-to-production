import { Router } from 'express';
import healthRoutes from './health.routes.js';
import expenseCoverageRequestRoutes from './expenseCoverageRequest.routes.js';
import authRoutes from './auth.routes.js';

const router = Router();

/**
 * API Routes
 * 
 * Health endpoint is mounted at root level for easy access.
 * API routes are mounted under /api/v1
 */

// Health check - publicly accessible
router.use('/health', healthRoutes);

// API v1 routes
router.use('/api/v1/auth', authRoutes);
router.use('/api/v1/expense-coverage-requests', expenseCoverageRequestRoutes);

export default router;
