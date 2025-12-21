import { success } from '../utils/responseHelpers.js';

/**
 * Health check controller.
 * Returns server status, uptime, and timestamp.
 */
export const getHealth = (req, res) => {
  const healthData = {
    status: 'healthy',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  };

  return success(res, healthData);
};
