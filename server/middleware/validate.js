import { ApiError } from '../utils/ApiError.js';

export const validate = (schema) => (req, res, next) => {
  try {
    const parsed = schema.parse({
      body: req.body,
      query: req.query,
      params: req.params
    });
    // Replace with sanitized/validated data
    if (parsed.body) req.body = parsed.body;
    if (parsed.query) req.query = parsed.query;
    if (parsed.params) req.params = parsed.params;
    next();
  } catch (error) {
    if (error.errors) {
      const errorMessages = error.errors.map(
        (err) => `${err.path.join('.') || 'field'}: ${err.message}`
      );
      return next(new ApiError(400, errorMessages.join('; '), errorMessages));
    }
    next(new ApiError(400, 'Invalid request data'));
  }
};
