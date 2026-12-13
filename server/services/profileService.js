import { User } from '../models/User.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { ApiError } from '../utils/ApiError.js';

export class ProfileService {
  static async getProfile(userId) {
    const user = await User.findById(userId);
    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    let profile = null;
    if (user.role === 'student') {
      profile = await StudentProfile.findOne({ user: userId });
      if (!profile) {
        // Auto-create blank profile if absent
        profile = await StudentProfile.create({
          user: userId,
          collegeName: user.college
        });
      }
    }

    return {
      user,
      profile
    };
  }

  static async updateProfile(userId, updateData) {
    const user = await User.findById(userId);
    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    // Update User name or college if provided
    if (updateData.fullName) user.fullName = updateData.fullName;
    if (updateData.collegeName) user.college = updateData.collegeName;
    await user.save();

    let profile = null;
    if (user.role === 'student') {
      const allowedFields = [
        'branch',
        'graduationYear',
        'collegeName',
        'cgpa',
        'skills',
        'preferredRoles',
        'preferredLocations',
        'interests',
        'linkedin',
        'github',
        'phone',
        'bio'
      ];

      const profilePayload = {};
      for (const field of allowedFields) {
        if (updateData[field] !== undefined) {
          profilePayload[field] = updateData[field];
        }
      }

      profile = await StudentProfile.findOneAndUpdate(
        { user: userId },
        { $set: profilePayload },
        { new: true, upsert: true, runValidators: true }
      );
    }

    return {
      user,
      profile
    };
  }
}
