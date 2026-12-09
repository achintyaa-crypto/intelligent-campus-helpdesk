import { Router } from 'express';
import mongoose from 'mongoose';
import env from '../config/env.js';
import { sendSuccess } from '../utils/apiResponse.js';

const router = Router();

/**
 * @route   GET /api/health
 * @desc    API System Health & Status Check
 * @access  Public
 */
router.get('/', (req, res) => {
  const dbState = mongoose.connection.readyState;
  const dbStatusMap = {
    0: 'Disconnected',
    1: 'Connected',
    2: 'Connecting',
    3: 'Disconnecting',
  };

  const healthData = {
    status: 'online',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    environment: env.NODE_ENV,
    database: {
      status: dbStatusMap[dbState] || 'Unknown',
      readyState: dbState,
    },
    version: '1.0.0',
  };

  return sendSuccess(res, 200, 'Smart Support API is operating normally', healthData);
});

export default router;
