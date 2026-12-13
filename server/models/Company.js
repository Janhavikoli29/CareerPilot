import mongoose from 'mongoose';

const companySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Company name is required'],
      unique: true,
      trim: true,
      maxlength: [100, 'Company name cannot exceed 100 characters']
    },
    website: {
      type: String,
      trim: true,
      default: ''
    },
    logoUrl: {
      type: String,
      trim: true,
      default: ''
    },
    industry: {
      type: String,
      required: [true, 'Industry is required'],
      trim: true,
      default: 'Technology'
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    headquarters: {
      type: String,
      trim: true,
      default: 'Remote'
    },
    tier: {
      type: String,
      enum: ['Startup', 'Mid-Size', 'Enterprise', 'FAANG+'],
      default: 'Enterprise'
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  {
    timestamps: true
  }
);

export const Company = mongoose.model('Company', companySchema);
