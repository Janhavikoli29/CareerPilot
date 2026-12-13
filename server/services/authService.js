import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { User } from '../models/User.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { EmailService } from './emailService.js';
import { ApiError } from '../utils/ApiError.js';
import { getJwtSecret } from '../utils/jwtHelper.js';

const signToken = (id) => {
  return jwt.sign({ id }, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
};

export class AuthService {
  static async register({
    fullName,
    email,
    password,
    college,
    graduationYear,
    branch,
    role = 'student'
  }) {
    // Prevent public registration as admin
    const assignedRole = role === 'admin' ? 'student' : role;

    // Check existing email
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      throw new ApiError(400, 'An account with this email address already exists');
    }

    // Placement officers require admin approval before logging in
    const isApproved = assignedRole !== 'placement_officer';

    const user = await User.create({
      fullName,
      email: email.toLowerCase(),
      password,
      college,
      role: assignedRole,
      isApproved,
      isActive: true
    });

    let profile = null;
    if (assignedRole === 'student') {
      profile = await StudentProfile.create({
        user: user._id,
        collegeName: college,
        graduationYear: graduationYear || 2026,
        branch: branch || 'Computer Science'
      });
    }

    const token = signToken(user._id);

    return {
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        college: user.college,
        isApproved: user.isApproved,
        isActive: user.isActive
      },
      profile,
      token,
      requiresApproval: !isApproved
    };
  }

  static async login({ email, password }) {
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) {
      throw new ApiError(401, 'Invalid email or password');
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      throw new ApiError(401, 'Invalid email or password');
    }

    if (!user.isActive) {
      throw new ApiError(401, 'Your account has been deactivated. Please contact support.');
    }

    if (user.role === 'placement_officer' && !user.isApproved) {
      throw new ApiError(
        403,
        'Your placement officer account is pending administrator approval. Please check back later.'
      );
    }

    const token = signToken(user._id);

    let profile = null;
    if (user.role === 'student') {
      profile = await StudentProfile.findOne({ user: user._id });
    }

    return {
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        college: user.college,
        isApproved: user.isApproved,
        isActive: user.isActive
      },
      profile,
      token
    };
  }

  static async forgotPassword(email, requestOrigin = null) {
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      // Return success message anyway to avoid user enumeration
      return {
        message: 'If an account exists with that email, a password reset link has been generated.'
      };
    }

    const resetToken = user.getResetPasswordToken();
    await user.save({ validateBeforeSave: false });

    const configuredClient = process.env.CLIENT_URL
      ? process.env.CLIENT_URL.split(',')[0].trim()
      : null;
    const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : null;
    const vercelUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null;
    const clientUrl =
      configuredClient || requestOrigin || vercelProd || vercelUrl || 'http://localhost:5173';
    const resetUrl = `${clientUrl}/reset-password/${resetToken}`;

    let delivery;
    try {
      delivery = await EmailService.sendPasswordResetEmail({
        toEmail: user.email,
        fullName: user.fullName,
        resetUrl
      });
    } catch (emailErr) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save({ validateBeforeSave: false });
      throw new ApiError(500, `Failed to send password reset email: ${emailErr.message}`);
    }

    return {
      message: delivery.delivered
        ? 'Password reset instructions have been sent to your email address.'
        : 'Password reset link generated. Check the server console (development mode).',
      devResetUrl: process.env.NODE_ENV !== 'production' ? resetUrl : undefined
    };
  }

  static async resetPassword(token, newPassword) {
    const hashedToken = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() }
    });

    if (!user) {
      throw new ApiError(400, 'Invalid or expired password reset token');
    }

    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    const authToken = signToken(user._id);

    return {
      message: 'Password successfully reset',
      token: authToken
    };
  }

  static async getCurrentUser(userId) {
    const user = await User.findById(userId);
    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    let profile = null;
    if (user.role === 'student') {
      profile = await StudentProfile.findOne({ user: user._id });
    }

    return {
      user,
      profile
    };
  }
}
