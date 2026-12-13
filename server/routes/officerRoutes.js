import express from 'express';
import {
  getStudents,
  getApplications,
  updateApplicationStage,
  getJobs,
  getDrives,
  createDrive,
  updateDrive,
  getStats
} from '../controllers/officerController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  updateStageSchema,
  createDriveSchema,
  updateDriveSchema
} from '../validations/officerValidation.js';

const router = express.Router();

// All officer routes require authentication and placement_officer or admin role
router.use(protect);
router.use(authorize('placement_officer', 'admin'));

router.get('/students', getStudents);
router.get('/applications', getApplications);
router.patch('/applications/:id/stage', validate(updateStageSchema), updateApplicationStage);
router.get('/jobs', getJobs);
router.get('/drives', getDrives);
router.post('/drives', validate(createDriveSchema), createDrive);
router.put('/drives/:id', validate(updateDriveSchema), updateDrive);
router.get('/stats', getStats);

export default router;
