import mongoose from 'mongoose';

const placementDriveSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Drive title is required'],
      trim: true
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: [true, 'Company reference is required']
    },
    academicYear: {
      type: String,
      required: true,
      default: '2025-2026'
    },
    description: {
      type: String,
      default: ''
    },
    driveDate: {
      type: Date,
      required: [true, 'Drive date is required']
    },
    venueOrLink: {
      type: String,
      default: 'Campus Auditorium / Virtual'
    },
    eligibilityCriteria: {
      minCgpa: {
        type: Number,
        default: 7.0
      },
      allowedBranches: {
        type: [String],
        default: ['Computer Science', 'Information Technology', 'Data Science & AI']
      },
      graduationYear: {
        type: Number,
        default: 2026
      }
    },
    coordinators: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ],
    status: {
      type: String,
      enum: ['Upcoming', 'Ongoing', 'Completed', 'Cancelled'],
      default: 'Upcoming'
    }
  },
  {
    timestamps: true
  }
);

export const PlacementDrive = mongoose.model('PlacementDrive', placementDriveSchema);
