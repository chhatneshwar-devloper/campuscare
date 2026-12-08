import { z } from 'zod';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
  MAINTENANCE_TYPES,
  PRIORITIES,
} from '../constants/domain.js';

export const registerStudentSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
  studentId: z.string().trim().min(2, 'Student ID / Roll Number is required').max(40),
  department: z.string().trim().optional().default(''),
  departmentName: z.string().trim().optional().default(''),
  course: z.string().trim().min(1, 'Course is required'),
  semester: z.string().trim().min(1, 'Semester is required'),
  year: z.string().trim().min(1, 'Year is required'),
  section: z.string().trim().optional().default('A'),
  phoneNumber: z.string().trim().min(7, 'Phone number is required').max(20),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10, 'Reset token is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phoneNumber: z.string().trim().max(20).optional(),
  course: z.string().trim().optional(),
  semester: z.string().trim().optional(),
  year: z.string().trim().optional(),
  section: z.string().trim().optional(),
  designation: z.string().trim().optional(),
  notificationPreferences: z
    .object({
      emailUpdates: z.boolean().optional(),
      emailAnnouncements: z.boolean().optional(),
      emailDeadlines: z.boolean().optional(),
    })
    .optional(),
});

export const createComplaintSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(200),
  description: z.string().trim().min(15, 'Description must be at least 15 characters').max(5000),
  category: z.enum(COMPLAINT_CATEGORIES),
  subcategory: z.string().trim().optional().default(''),
  department: z.string().trim().optional().default(''),
  building: z.string().trim().optional().default(''),
  floorRoom: z.string().trim().optional().default(''),
  locationText: z.string().trim().optional().default(''),
  priority: z.enum(PRIORITIES).optional().default('Medium'),
  isAnonymous: z
    .union([z.boolean(), z.string()])
    .optional()
    .transform((v) => v === true || v === 'true'),
  coordinates: z
    .union([
      z.object({ lat: z.number(), lng: z.number() }),
      z.string(),
    ])
    .optional()
    .transform((val) => {
      if (!val) return null;
      if (typeof val === 'string') {
        try {
          const parsed = JSON.parse(val);
          if (typeof parsed?.lat === 'number' && typeof parsed?.lng === 'number') return parsed;
        } catch {
          return null;
        }
        return null;
      }
      return val;
    }),
});

export const updateStatusSchema = z.object({
  status: z.enum(COMPLAINT_STATUSES),
  note: z.string().trim().max(2000).optional().default(''),
  isInternal: z
    .union([z.boolean(), z.string()])
    .optional()
    .transform((v) => v === true || v === 'true'),
  estimatedResolutionAt: z.string().optional().nullable(),
  rejectionReason: z.string().trim().max(1000).optional().default(''),
});

export const assignComplaintSchema = z.object({
  staffId: z.string().min(1).optional().nullable(),
  departmentId: z.string().min(1).optional().nullable(),
  priority: z.enum(PRIORITIES).optional(),
  hideAssignedStaffFromStudent: z.boolean().optional(),
  note: z.string().trim().max(1000).optional().default(''),
});

export const feedbackSchema = z.object({
  overallRating: z.number().min(1).max(5),
  resolutionQuality: z.number().min(1).max(5),
  staffBehaviour: z.number().min(1).max(5),
  timeSatisfaction: z.number().min(1).max(5),
  wasSolved: z.boolean(),
  writtenFeedback: z.string().trim().max(2000).optional().default(''),
});

export const createMaintenanceSchema = z.object({
  equipmentType: z.enum(MAINTENANCE_TYPES),
  title: z.string().trim().min(4).max(200),
  description: z.string().trim().min(10).max(3000),
  building: z.string().trim().min(1, 'Building is required'),
  floorRoom: z.string().trim().optional().default(''),
  priority: z.enum(PRIORITIES).optional().default('Medium'),
  syncWithComplaintSystem: z
    .union([z.boolean(), z.string()])
    .optional()
    .transform((v) => v !== false && v !== 'false'),
});
