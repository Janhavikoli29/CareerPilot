import { Router } from 'express';
import {
  startSession,
  submitAnswer,
  getMyHistory,
  getSession
} from '../controllers/interviewController.js';
import { protect, authorize } from '../middleware/auth.js';
import { aiLimiter } from '../config/rateLimiter.js';

const router = Router();

router.use(protect);
router.use(authorize('student'));

const useAiLimit = process.env.NODE_ENV !== 'test' ? [aiLimiter] : [];

router.post('/generate', ...useAiLimit, startSession);
router.post('/evaluate', ...useAiLimit, submitAnswer);
router.get('/history', getMyHistory);
router.get('/:id', getSession);

export default router;
