import mongoose from 'mongoose';

const aiAnalysisHistorySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    analysisType: {
      type: String,
      enum: [
        'resume_analysis',
        'resume_job_match',
        'job_recommendation',
        'interview_feedback'
      ],
      required: true,
      index: true
    },
    resumeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume'
    },
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job'
    },
    overallScore: {
      type: Number,
      min: 0,
      max: 100
    },
    results: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    },
    modelUsed: {
      type: String,
      default: 'gemini-1.5-flash'
    },
    executionDurationMs: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

export const AIAnalysisHistory = mongoose.model(
  'AIAnalysisHistory',
  aiAnalysisHistorySchema
);
