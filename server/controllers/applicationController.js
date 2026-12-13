import { ApplicationService } from '../services/applicationService.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const apply = asyncHandler(async (req, res) => {
  const result = await ApplicationService.apply(req.user._id, req.body);
  return new ApiResponse(201, result, 'Application submitted successfully!').send(res);
});

export const getMyApplications = asyncHandler(async (req, res) => {
  const result = await ApplicationService.getMyApplications(req.user._id, req.query);
  return new ApiResponse(
    200,
    result.applications,
    'Applications retrieved successfully',
    result.pagination
  ).send(res);
});

export const getApplicationById = asyncHandler(async (req, res) => {
  const result = await ApplicationService.getApplicationById(req.params.id, req.user);
  return new ApiResponse(200, result, 'Application retrieved successfully').send(res);
});

export const updateStatus = asyncHandler(async (req, res) => {
  const result = await ApplicationService.updateStatus(
    req.params.id,
    req.body,
    req.user
  );
  return new ApiResponse(200, result, 'Application status updated').send(res);
});

export const updateNotesAndRecruiter = asyncHandler(async (req, res) => {
  const result = await ApplicationService.updateNotesAndRecruiter(
    req.params.id,
    req.body,
    req.user
  );
  return new ApiResponse(200, result, 'Notes and recruiter info updated').send(res);
});

export const deleteApplication = asyncHandler(async (req, res) => {
  const result = await ApplicationService.deleteApplication(req.params.id, req.user);
  return new ApiResponse(200, result, result.message).send(res);
});

export const getStudentDashboardStats = asyncHandler(async (req, res) => {
  const result = await ApplicationService.getStudentDashboardStats(req.user._id);
  return new ApiResponse(200, result, 'Student dashboard stats retrieved').send(res);
});
