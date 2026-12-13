import mongoose from 'mongoose';

const studentProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true
    },
    branch: {
      type: String,
      trim: true,
      default: 'Computer Science'
    },
    graduationYear: {
      type: Number,
      min: 2020,
      max: 2035,
      default: 2026
    },
    collegeName: {
      type: String,
      trim: true
    },
    cgpa: {
      type: Number,
      min: [0.0, 'CGPA cannot be below 0'],
      max: [10.0, 'CGPA cannot exceed 10'],
      default: 8.0
    },
    skills: {
      type: [String],
      default: []
    },
    preferredRoles: {
      type: [String],
      default: []
    },
    preferredLocations: {
      type: [String],
      default: []
    },
    interests: {
      type: [String],
      default: []
    },
    linkedin: {
      type: String,
      trim: true,
      default: ''
    },
    github: {
      type: String,
      trim: true,
      default: ''
    },
    phone: {
      type: String,
      trim: true,
      default: ''
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

export const StudentProfile = mongoose.model('StudentProfile', studentProfileSchema);
