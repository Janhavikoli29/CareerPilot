import { connectDB } from '../server/config/db.js';
import app from '../server/app.js';

/**
 * Vercel Serverless Function entry point.
 * Ensures the cached Mongoose connection is established before delegating to Express.
 */
export default async function handler(req, res) {
  try {
    await connectDB();
  } catch (err) {
    console.error('[Vercel API] Database connection error:', err.message);
    if (!req.url?.startsWith('/api/health')) {
      return res.status(503).json({
        success: false,
        message: 'Database connection unavailable. Please check MONGODB_URI configuration.'
      });
    }
  }

  return app(req, res);
}
