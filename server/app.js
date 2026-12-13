import express from 'express';
import mongoose from 'mongoose';
import helmet from 'helmet';
import cors from 'cors';
import mongoSanitize from 'express-mongo-sanitize';
import hpp from 'hpp';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes.js';
import jobRoutes from './routes/jobRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import applicationRoutes from './routes/applicationRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import resumeRoutes from './routes/resumeRoutes.js';
import recommendationRoutes from './routes/recommendationRoutes.js';
import interviewRoutes from './routes/interviewRoutes.js';
import officerRoutes from './routes/officerRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';
import { apiLimiter } from './config/rateLimiter.js';
import { ApiError } from './utils/ApiError.js';
import { ApiResponse } from './utils/ApiResponse.js';

dotenv.config();

const app = express();

// Trust proxy for rate limiting behind reverse proxies
app.set('trust proxy', 1);

// Set secure HTTP headers
app.use(helmet());

// CORS configuration (allow-list supporting local dev and Vercel deployments)
const getAllowedOrigins = () => {
  const origins = new Set();

  if (process.env.CLIENT_URL) {
    process.env.CLIENT_URL.split(',')
      .map((s) => s.trim().replace(/\/$/, ''))
      .filter(Boolean)
      .forEach((o) => origins.add(o));
  }

  [
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
  ]
    .filter(Boolean)
    .forEach((host) => origins.add(`https://${host.replace(/^https?:\/\//, '')}`));

  if (process.env.NODE_ENV !== 'production') {
    origins.add('http://localhost:5173');
    origins.add('http://localhost:3000');
    origins.add('http://127.0.0.1:5173');
  }

  return origins;
};

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (server-to-server, same-origin GET, curl)
      if (!origin || getAllowedOrigins().has(origin)) {
        return callback(null, true);
      }
      return callback(new ApiError(403, 'Blocked by CORS policy'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  })
);

// Body parsing middleware (capped at 4mb to stay within Vercel's 4.5 MB request body limit)
app.use(express.json({ limit: '4mb' }));
app.use(express.urlencoded({ extended: true, limit: '4mb' }));

// Sanitize against NoSQL Query Injection
app.use(mongoSanitize());

// Prevent HTTP Parameter Pollution
app.use(hpp());

// General API rate limiter
if (process.env.NODE_ENV !== 'test') {
  app.use('/api', apiLimiter);
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  return new ApiResponse(200, {
    status: 'healthy',
    database: dbReady ? 'connected' : 'disconnected',
    environment: process.env.VERCEL_ENV || process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  }, 'CareerPilot API is running smoothly').send(res);
});

// Mount Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/jobs', jobRoutes);
app.use('/api/v1/profile', profileRoutes);
app.use('/api/v1/applications', applicationRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/ai/resume', resumeRoutes);
app.use('/api/v1/ai/recommendations', recommendationRoutes);
app.use('/api/v1/ai/interview', interviewRoutes);
app.use('/api/v1/officer', officerRoutes);
app.use('/api/v1/admin', adminRoutes);

// Catch-all 404 handler for undefined API routes
app.use('/api/*', (req, res, next) => {
  next(new ApiError(404, `Endpoint ${req.originalUrl} not found on this server`));
});

// Central Error Handling Middleware
app.use(errorHandler);

export default app;
