import { InterviewService } from '../services/interviewService.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * @desc Generate interview questions and initialize a mock session
 * @route POST /api/v1/ai/interview/generate
 * @access Private (Student only)
 */
export const startSession = asyncHandler(async (req, res) => {
  const result = await InterviewService.createSession(req.user._id, req.body);
  return new ApiResponse(
    201,
    result,
    'Interview session initialized successfully'
  ).send(res);
});

/**
 * @desc Submit and evaluate a candidate's practice answer
 * @route POST /api/v1/ai/interview/evaluate
 * @access Private (Student only)
 */
export const submitAnswer = asyncHandler(async (req, res) => {
  const result = await InterviewService.evaluateAnswer(req.user._id, req.body);
  return new ApiResponse(
    200,
    result,
    'Answer evaluated successfully'
  ).send(res);
});

/**
 * @desc Retrieve student's past interview sessions
 * @route GET /api/v1/ai/interview/history
 * @access Private (Student only)
 */
export const getMyHistory = asyncHandler(async (req, res) => {
  const history = await InterviewService.getHistory(req.user._id, req.query);
  return new ApiResponse(
    200,
    history,
    'Interview history retrieved successfully'
  ).send(res);
});

/**
 * @desc Retrieve a specific interview session
 * @route GET /api/v1/ai/interview/:id
 * @access Private (Student only)
 */
export const getSession = asyncHandler(async (req, res) => {
  const session = await InterviewService.getSessionById(req.user._id, req.params.id);
  return new ApiResponse(
    200,
    session,
    'Interview session retrieved successfully'
  ).send(res);
});
