import { AuthService } from '../services/authService.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const register = asyncHandler(async (req, res) => {
  const result = await AuthService.register(req.body);
  const message = result.requiresApproval
    ? 'Account created successfully. Your placement officer account is awaiting administrator approval.'
    : 'Registration successful! Welcome to CareerPilot.';

  return new ApiResponse(201, result, message).send(res);
});

export const login = asyncHandler(async (req, res) => {
  const result = await AuthService.login(req.body);
  return new ApiResponse(200, result, 'Logged in successfully').send(res);
});

export const logout = asyncHandler(async (req, res) => {
  return new ApiResponse(200, null, 'Logged out successfully').send(res);
});

export const getMe = asyncHandler(async (req, res) => {
  const result = await AuthService.getCurrentUser(req.user._id);
  return new ApiResponse(200, result, 'Current user retrieved').send(res);
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const host = req.get('host');
  const requestOrigin = host ? `${req.protocol}://${host}` : null;
  const result = await AuthService.forgotPassword(req.body.email, requestOrigin);
  return new ApiResponse(200, result, result.message).send(res);
});

export const resetPassword = asyncHandler(async (req, res) => {
  const result = await AuthService.resetPassword(req.params.token, req.body.password);
  return new ApiResponse(200, result, result.message).send(res);
});
