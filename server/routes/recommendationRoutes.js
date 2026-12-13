import { Router } from 'express';
import { getJobRecommendations } from '../controllers/recommendationController.js';
import { protect, authorize } from '../middleware/auth.js';
import { aiLimiter } from '../config/rateLimiter.js';

const router = Router();

router.use(protect);
router.use(authorize('student'));

if (process.env.NODE_ENV !== 'test') {
  router.use(aiLimiter);
}

router.get('/', getJobRecommendations);

export default router;
