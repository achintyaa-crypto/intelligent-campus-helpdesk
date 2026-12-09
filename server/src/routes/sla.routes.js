import { Router } from 'express';
import {
  getSLAPolicies,
  createSLAPolicy,
  updateSLAPolicy,
  getSLABreachMetrics,
  triggerManualCheck,
} from '../controllers/sla.controller.js';
import { protect, restrictTo } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);

router.get('/', getSLAPolicies);
router.get('/metrics', restrictTo('agent', 'admin'), getSLABreachMetrics);
router.post('/check', restrictTo('admin'), triggerManualCheck);
router.post('/', restrictTo('admin'), createSLAPolicy);
router.put('/:id', restrictTo('admin'), updateSLAPolicy);

export default router;
