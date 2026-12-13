import { Router } from 'express';
import {
  apply,
  getMyApplications,
  getApplicationById,
  updateStatus,
  updateNotesAndRecruiter,
  deleteApplication,
  getStudentDashboardStats
} from '../controllers/applicationController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  applyJobSchema,
  updateStatusSchema,
  updateNotesSchema
} from '../validations/applicationValidation.js';

const router = Router();

router.use(protect);

router.post('/', authorize('student'), validate(applyJobSchema), apply);
router.get('/my', authorize('student'), getMyApplications);
router.get('/stats/student', authorize('student'), getStudentDashboardStats);

router.get('/:id', getApplicationById);
router.patch('/:id/status', validate(updateStatusSchema), updateStatus);
router.patch('/:id/notes', validate(updateNotesSchema), updateNotesAndRecruiter);
router.delete('/:id', deleteApplication);

export default router;
