import { Router } from 'express';
import {
  uploadAndAnalyzeResume,
  analyzeResumeText,
  matchResumeWithJob,
  getAnalysisHistory
} from '../controllers/resumeController.js';
import { protect, authorize } from '../middleware/auth.js';
import { uploadResume } from '../middleware/upload.js';
import { aiLimiter } from '../config/rateLimiter.js';

const router = Router();

router.use(protect);
router.use(authorize('student'));

const useAiLimit = process.env.NODE_ENV !== 'test' ? [aiLimiter] : [];

router.post('/upload', ...useAiLimit, uploadResume, uploadAndAnalyzeResume);
router.post('/analyze', ...useAiLimit, analyzeResumeText);
router.post('/match-job', ...useAiLimit, matchResumeWithJob);
router.get('/history', getAnalysisHistory);

export default router;
