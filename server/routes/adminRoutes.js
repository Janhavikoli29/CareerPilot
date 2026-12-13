import express from 'express';
import {
  getUsers,
  toggleUserStatus,
  approveOfficer,
  getCompanies,
  createCompany,
  updateCompany,
  getStats
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createCompanySchema, updateCompanySchema } from '../validations/adminValidation.js';

const router = express.Router();

// All admin routes require authentication and admin role
router.use(protect);
router.use(authorize('admin'));

router.get('/users', getUsers);
router.patch('/users/:id/toggle-status', toggleUserStatus);
router.patch('/users/:id/approve-officer', approveOfficer);
router.get('/companies', getCompanies);
router.post('/companies', validate(createCompanySchema), createCompany);
router.put('/companies/:id', validate(updateCompanySchema), updateCompany);
router.get('/stats', getStats);

export default router;
