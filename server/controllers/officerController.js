import { OfficerService } from '../services/officerService.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getStudents = asyncHandler(async (req, res) => {
  const result = await OfficerService.getStudents(req.query);
  return new ApiResponse(
    200,
    result.students,
    'Student directory retrieved successfully',
    result.pagination
  ).send(res);
});

export const getApplications = asyncHandler(async (req, res) => {
  const result = await OfficerService.getOfficerApplications(req.user, req.query);
  return new ApiResponse(
    200,
    result.applications,
    'Officer applications retrieved successfully',
    result.pagination
  ).send(res);
});

export const updateApplicationStage = asyncHandler(async (req, res) => {
  const result = await OfficerService.updateApplicationStage(
    req.user,
    req.params.id,
    req.body
  );
  return new ApiResponse(200, result, 'Application stage updated successfully').send(res);
});

export const getJobs = asyncHandler(async (req, res) => {
  const result = await OfficerService.getJobs(req.user, req.query);
  return new ApiResponse(
    200,
    result.jobs,
    'Officer jobs retrieved successfully',
    result.pagination
  ).send(res);
});

export const getDrives = asyncHandler(async (req, res) => {
  const result = await OfficerService.getDrives(req.query);
  return new ApiResponse(200, result, 'Placement drives retrieved successfully').send(res);
});

export const createDrive = asyncHandler(async (req, res) => {
  const result = await OfficerService.createDrive(req.user, req.body);
  return new ApiResponse(201, result, 'Placement drive scheduled successfully').send(res);
});

export const updateDrive = asyncHandler(async (req, res) => {
  const result = await OfficerService.updateDrive(req.params.id, req.body);
  return new ApiResponse(200, result, 'Placement drive updated successfully').send(res);
});

export const getStats = asyncHandler(async (req, res) => {
  const result = await OfficerService.getPlacementStats(req.user);
  return new ApiResponse(200, result, 'Placement metrics retrieved successfully').send(res);
});
