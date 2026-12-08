import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Department from '../models/Department.js';
import Notification from '../models/Notification.js';
import { env, getIntegrationStatus } from '../config/env.js';
import { ROLES } from '../constants/domain.js';
import { signToken } from '../middleware/auth.js';
import { recordAuditLog } from '../services/auditService.js';
import { sendEmail } from '../services/emailService.js';
import { persistUploadedFiles } from '../services/uploadService.js';

export async function registerStudent(req, res, next) {
  try {
    const {
      fullName,
      email,
      password,
      studentId,
      department,
      departmentName,
      course,
      semester,
      year,
      section,
      phoneNumber,
    } = req.body;

    const existingEmail = await User.findOne({ email: email.toLowerCase() });
    if (existingEmail) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const existingRoll = await User.findOne({ studentId: studentId.trim() });
    if (existingRoll) {
      return res.status(409).json({ message: 'This Student ID / Roll Number is already registered.' });
    }

    let deptDoc = null;
    if (department && /^[a-fA-F0-9]{24}$/.test(department)) {
      deptDoc = await Department.findById(department);
    } else if (departmentName || department) {
      deptDoc = await Department.findOne({
        name: { $regex: new RegExp(`^${(departmentName || department).trim()}$`, 'i') },
      });
    }

    const passwordHash = await bcrypt.hash(password, env.bcryptSaltRounds);

    const user = await User.create({
      fullName,
      email: email.toLowerCase(),
      passwordHash,
      role: ROLES.STUDENT,
      studentId: studentId.trim(),
      department: deptDoc?._id || null,
      departmentName: deptDoc?.name || departmentName || department || 'General',
      course,
      semester,
      year,
      section: section || 'A',
      phoneNumber,
      isApproved: true,
      isActive: true,
    });

    const token = signToken(user);
    await recordAuditLog({
      actor: user,
      action: 'STUDENT_REGISTERED',
      entityType: 'User',
      entityId: user._id,
      req,
    });

    res.status(201).json({
      message: 'Registration successful. Welcome to CampusCare!',
      token,
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() })
      .select('+passwordHash')
      .populate('department', 'name code')
      .populate('assignedHostel', 'name code type');

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'Account is deactivated. Contact administrator.' });
    }
    if (!user.isApproved) {
      return res.status(403).json({ message: 'Staff account is awaiting administrator approval.' });
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = signToken(user);

    await recordAuditLog({
      actor: user,
      action: 'USER_LOGIN',
      entityType: 'User',
      entityId: user._id,
      req,
    });

    res.json({
      message: 'Login successful',
      token,
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(req, res) {
  if (req.user) {
    await recordAuditLog({
      actor: req.user,
      action: 'USER_LOGOUT',
      entityType: 'User',
      entityId: req.user._id,
      req,
    });
  }
  res.clearCookie('token');
  res.json({ message: 'Logged out successfully.' });
}

export async function getMe(req, res, next) {
  try {
    const unreadNotifications = await Notification.countDocuments({
      user: req.user._id,
      isRead: false,
    });

    res.json({
      user: req.user.toSafeObject(),
      unreadNotifications,
      integrations: getIntegrationStatus(),
    });
  } catch (err) {
    next(err);
  }
}

export async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });

    // Always respond consistently to prevent email enumeration
    if (!user) {
      return res.json({
        message: 'If an account matches that email, password reset instructions have been sent.',
      });
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    user.resetPasswordTokenHash = tokenHash;
    user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();

    const resetLink = `${env.clientUrl}/reset-password?token=${rawToken}`;
    const mailResult = await sendEmail({
      to: user.email,
      subject: 'CampusCare Password Reset Request',
      text: `You requested a password reset. Open this link within 30 minutes: ${resetLink}`,
    });

    const response = {
      message: 'If an account matches that email, password reset instructions have been sent.',
    };

    // Only expose preview info in non-production when SMTP is not configured
    if (!mailResult.delivered && env.nodeEnv !== 'production') {
      response.devFallbackNote =
        'SMTP is not configured. In development mode, use the reset token logged on the server or provided here for testing.';
      response.devResetToken = rawToken;
    }

    res.json(response);
  } catch (err) {
    next(err);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const { token, newPassword } = req.body;
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+resetPasswordTokenHash +resetPasswordExpires +passwordHash');

    if (!user) {
      return res.status(400).json({ message: 'Reset token is invalid or has expired.' });
    }

    user.passwordHash = await bcrypt.hash(newPassword, env.bcryptSaltRounds);
    user.resetPasswordTokenHash = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    await recordAuditLog({
      actor: user,
      action: 'PASSWORD_RESET',
      entityType: 'User',
      entityId: user._id,
      req,
    });

    res.json({ message: 'Password reset successful. You can now log in with your new password.' });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+passwordHash');

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }

    user.passwordHash = await bcrypt.hash(newPassword, env.bcryptSaltRounds);
    await user.save();

    await recordAuditLog({
      actor: user,
      action: 'PASSWORD_CHANGED',
      entityType: 'User',
      entityId: user._id,
      req,
    });

    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const allowedFields = [
      'fullName',
      'phoneNumber',
      'course',
      'semester',
      'year',
      'section',
      'designation',
      'notificationPreferences',
    ];
    const updates = {};
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    const updated = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    }).populate('department', 'name code');

    res.json({
      message: 'Profile updated successfully.',
      user: updated.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
}

export async function uploadAvatar(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please select an image file.' });
    }
    const uploaded = await persistUploadedFiles([req.file]);
    const avatarUrl = uploaded[0]?.url || '';
    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { avatarUrl },
      { new: true }
    ).populate('department', 'name code');

    res.json({
      message: 'Profile picture updated.',
      avatarUrl,
      user: updated.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
}
