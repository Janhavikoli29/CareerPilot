import { Router } from 'express';
import {
  getJobs,
  getJobById,
  toggleBookmark,
  getMyBookmarks,
  createJob,
  updateJob,
  deleteJob
} from '../controllers/jobController.js';
import { protect, authorize } from '../middleware/auth.js';
import { optionalAuth } from '../middleware/optionalAuth.js';
import { validate } from '../middleware/validate.js';
import { jobQuerySchema, createJobSchema, updateJobSchema } from '../validations/jobValidation.js';

const router = Router();

router.get('/', optionalAuth, validate(jobQuerySchema), getJobs);
router.get('/bookmarks/my', protect, getMyBookmarks);
router.get('/:id', optionalAuth, getJobById);

router.post('/:id/bookmark', protect, authorize('student'), toggleBookmark);

router.post(
  '/',
  protect,
  authorize('placement_officer', 'admin'),
  validate(createJobSchema),
  createJob
);
router.put('/:id', protect, authorize('placement_officer', 'admin'), validate(updateJobSchema), updateJob);
router.delete('/:id', protect, authorize('placement_officer', 'admin'), deleteJob);

export default router;
