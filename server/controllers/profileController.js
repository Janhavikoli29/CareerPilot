import { ProfileService } from '../services/profileService.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getProfile = asyncHandler(async (req, res) => {
  const result = await ProfileService.getProfile(req.user._id);
  return new ApiResponse(200, result, 'Profile retrieved successfully').send(res);
});

export const updateProfile = asyncHandler(async (req, res) => {
  const result = await ProfileService.updateProfile(req.user._id, req.body);
  return new ApiResponse(200, result, 'Profile updated successfully').send(res);
});
