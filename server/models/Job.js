import mongoose from 'mongoose';

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
      maxlength: [150, 'Job title cannot exceed 150 characters']
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: [true, 'Company reference is required']
    },
    companyName: {
      type: String,
      required: true,
      trim: true
    },
    logo: {
      type: String,
      default: ''
    },
    description: {
      type: String,
      required: [true, 'Job description is required']
    },
    requiredTechnicalSkills: {
      type: [String],
      required: [true, 'At least one technical skill is required'],
      validate: {
        validator: function (skills) {
          return skills && skills.length > 0;
        },
        message: 'Please provide at least one required technical skill'
      }
    },
    requiredSoftSkills: {
      type: [String],
      default: []
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true
    },
    salaryMin: {
      type: Number,
      default: 0,
      min: [0, 'Salary cannot be negative']
    },
    salaryMax: {
      type: Number,
      default: 0,
      min: [0, 'Salary cannot be negative']
    },
    jobType: {
      type: String,
      enum: ['Full-time', 'Internship', 'Contract', 'Co-op'],
      required: [true, 'Job type is required']
    },
    experienceLevel: {
      type: String,
      enum: ['Fresher', '0-1 Years', '1-3 Years', 'Entry-Level'],
      default: 'Fresher'
    },
    deadline: {
      type: Date,
      required: [true, 'Application deadline is required']
    },
    eligibility: {
      minCgpa: {
        type: Number,
        default: 0.0,
        min: 0,
        max: 10
      },
      branches: {
        type: [String],
        default: [] // Empty means eligible for all branches
      },
      graduationYears: {
        type: [Number],
        default: [] // Empty means eligible for all years
      }
    },
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

// Text search index for title and description
jobSchema.index({ title: 'text', description: 'text' });

// Compound and filter indexes
jobSchema.index({ location: 1 });
jobSchema.index({ jobType: 1 });
jobSchema.index({ deadline: 1 });
jobSchema.index({ isActive: 1 });
jobSchema.index({ salaryMin: 1, salaryMax: 1 });
jobSchema.index({ requiredTechnicalSkills: 1 });
jobSchema.index({ isActive: 1, deadline: 1, location: 1, jobType: 1 });

export const Job = mongoose.model('Job', jobSchema);
