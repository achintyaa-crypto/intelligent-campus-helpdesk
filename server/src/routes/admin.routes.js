import { Router } from 'express';
import {
  getDashboardStats,
  getUsers,
  updateUser,
  deleteUser,
} from '../controllers/admin.controller.js';
import { protect, restrictTo } from '../middleware/authMiddleware.js';

const router = Router();

// Protect all admin routes and restrict strictly to admin role
router.use(protect);
router.use(restrictTo('admin'));

router.get('/dashboard', getDashboardStats);
router.get('/users', getUsers);
router.patch('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);

export default router;
