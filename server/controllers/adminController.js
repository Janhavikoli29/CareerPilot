import { AdminService } from '../services/adminService.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getUsers = asyncHandler(async (req, res) => {
  const result = await AdminService.getUsers(req.query);
  return new ApiResponse(
    200,
    result.users,
    'Users retrieved successfully',
    result.pagination
  ).send(res);
});

export const toggleUserStatus = asyncHandler(async (req, res) => {
  const result = await AdminService.toggleUserStatus(req.user, req.params.id);
  return new ApiResponse(200, result, 'User status updated successfully').send(res);
});

export const approveOfficer = asyncHandler(async (req, res) => {
  const result = await AdminService.approveOfficer(req.user, req.params.id);
  return new ApiResponse(200, result, 'Placement officer approved successfully').send(res);
});

export const getCompanies = asyncHandler(async (req, res) => {
  const result = await AdminService.getCompanies(req.query);
  return new ApiResponse(
    200,
    result.companies,
    'Companies retrieved successfully',
    result.pagination
  ).send(res);
});

export const createCompany = asyncHandler(async (req, res) => {
  const result = await AdminService.createCompany(req.user, req.body);
  return new ApiResponse(201, result, 'Partner company created successfully').send(res);
});

export const updateCompany = asyncHandler(async (req, res) => {
  const result = await AdminService.updateCompany(req.params.id, req.body);
  return new ApiResponse(200, result, 'Company updated successfully').send(res);
});

export const getStats = asyncHandler(async (req, res) => {
  const result = await AdminService.getPlatformStats();
  return new ApiResponse(200, result, 'Platform telemetry retrieved successfully').send(res);
});
