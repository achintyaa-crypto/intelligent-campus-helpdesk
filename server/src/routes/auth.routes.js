import { Router } from 'express';
import {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
  getAgents,
} from '../controllers/auth.controller.js';
import { protect, restrictTo } from '../middleware/authMiddleware.js';
import { authLimiter } from '../middleware/rateLimitMiddleware.js';

const router = Router();

// Public authentication routes (with brute-force rate limiting)
router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);

// Protected session routes
router.use(protect);
router.get('/me', getMe);
router.put('/profile', updateProfile);
router.put('/password', changePassword);
router.get('/agents', restrictTo('agent', 'admin'), getAgents);

export default router;
