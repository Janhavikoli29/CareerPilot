import { JobService } from '../services/jobService.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getJobs = asyncHandler(async (req, res) => {
  const userId = req.user?._id || null;
  const result = await JobService.getJobs(req.query, userId);
  return new ApiResponse(
    200,
    result.jobs,
    'Jobs retrieved successfully',
    result.pagination
  ).send(res);
});

export const getJobById = asyncHandler(async (req, res) => {
  const userId = req.user?._id || null;
  const result = await JobService.getJobById(req.params.id, userId);
  return new ApiResponse(200, result, 'Job details retrieved successfully').send(res);
});

export const toggleBookmark = asyncHandler(async (req, res) => {
  const result = await JobService.toggleBookmark(req.params.id, req.user._id);
  return new ApiResponse(200, result, result.message).send(res);
});

export const getMyBookmarks = asyncHandler(async (req, res) => {
  const result = await JobService.getMyBookmarks(req.user._id, req.query);
  return new ApiResponse(
    200,
    result.jobs,
    'Bookmarked jobs retrieved',
    result.pagination
  ).send(res);
});

export const createJob = asyncHandler(async (req, res) => {
  const result = await JobService.createJob(req.body, req.user);
  return new ApiResponse(201, result, 'Job posting created successfully').send(res);
});

export const updateJob = asyncHandler(async (req, res) => {
  const result = await JobService.updateJob(req.params.id, req.body, req.user);
  return new ApiResponse(200, result, 'Job posting updated successfully').send(res);
});

export const deleteJob = asyncHandler(async (req, res) => {
  const result = await JobService.deleteJob(req.params.id, req.user);
  return new ApiResponse(200, result, result.message).send(res);
});
