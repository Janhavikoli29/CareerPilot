import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema({
  questionText: {
    type: String,
    required: true
  },
  expectedAnswerGuidelines: {
    type: String,
    default: ''
  },
  userAnswer: {
    type: String,
    default: ''
  },
  aiFeedback: {
    type: String,
    default: ''
  },
  score: {
    type: Number,
    min: 0,
    max: 10,
    default: 0
  }
});

const interviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    category: {
      type: String,
      required: true,
      index: true
    },
    roleOrSkill: {
      type: String,
      default: ''
    },
    questions: [questionSchema],
    overallScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    mode: {
      type: String,
      enum: ['practice', 'assessment'],
      default: 'practice'
    }
  },
  {
    timestamps: true
  }
);

export const Interview = mongoose.model('Interview', interviewSchema);
