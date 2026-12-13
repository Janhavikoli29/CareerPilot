import { RecommendationService } from '../services/recommendationService.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * @desc Get AI-powered job recommendations tailored for the authenticated student
 * @route GET /api/v1/ai/recommendations
 * @access Private (Student only)
 */
export const getJobRecommendations = asyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit, 10) || 10, 30);
  const minMatch = Math.max(parseInt(req.query.minMatch, 10) || 0, 0);

  const result = await RecommendationService.getRecommendationsForStudent(
    req.user._id,
    { limit, minMatch }
  );

  return new ApiResponse(
    200,
    result,
    'Personalized job recommendations retrieved successfully'
  ).send(res);
});
