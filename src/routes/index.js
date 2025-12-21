import { Router } from 'express';
import healthRoutes from './health.routes.js';

const router = Router();

/**
 * API Routes
 * 
 * Health endpoint is mounted at root level for easy access.
 * Future API routes will be mounted under /api/v1
 */

// Health check - publicly accessible
router.use('/health', healthRoutes);

// Future routes will be added here:
// router.use('/api/v1/...', ...Routes);

export default router;
