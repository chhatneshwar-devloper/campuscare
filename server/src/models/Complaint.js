import mongoose from 'mongoose';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
  PRIORITIES,
} from '../constants/domain.js';

const mediaItemSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    resourceType: { type: String, enum: ['image', 'video', 'document'], default: 'image' },
    originalName: { type: String, default: '' },
  },
  { _id: false }
);

const escalationEntrySchema = new mongoose.Schema(
  {
    level: { type: Number, required: true },
    escalatedAt: { type: Date, default: Date.now },
    reason: { type: String, default: 'SLA deadline exceeded' },
    escalatedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { _id: false }
);

const complaintSchema = new mongoose.Schema(
  {
    trackingId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Complaint title is required'],
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      required: [true, 'Detailed description is required'],
      trim: true,
      maxlength: 5000,
    },
    category: {
      type: String,
      enum: COMPLAINT_CATEGORIES,
      required: true,
      index: true,
    },
    subcategory: {
      type: String,
      trim: true,
      default: '',
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
      index: true,
    },
    building: {
      type: String,
      trim: true,
      default: '',
    },
    floorRoom: {
      type: String,
      trim: true,
      default: '',
    },
    locationText: {
      type: String,
      trim: true,
      default: '',
    },
    coordinates: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
    showOnPublicMap: {
      type: Boolean,
      default: true,
    },
    media: {
      type: [mediaItemSchema],
      default: [],
    },
    priority: {
      type: String,
      enum: PRIORITIES,
      default: 'Medium',
      index: true,
    },
    status: {
      type: String,
      enum: COMPLAINT_STATUSES,
      default: 'Submitted',
      index: true,
    },
    isAnonymous: {
      type: Boolean,
      default: false,
      index: true,
    },
    isSensitive: {
      type: Boolean,
      default: false,
      index: true,
    },
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    assignedStaff: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    hideAssignedStaffFromStudent: {
      type: Boolean,
      default: false,
    },
    supporters: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    estimatedResolutionAt: {
      type: Date,
      default: null,
    },
    deadlineAt: {
      type: Date,
      required: true,
      index: true,
    },
    lastReminderSentAt: {
      type: Date,
      default: null,
    },
    isOverdue: {
      type: Boolean,
      default: false,
      index: true,
    },
    escalationLevel: {
      type: Number,
      default: 0,
    },
    escalationHistory: {
      type: [escalationEntrySchema],
      default: [],
    },
    resolutionNotes: {
      type: String,
      default: '',
    },
    resolutionProof: {
      type: [mediaItemSchema],
      default: [],
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    rejectionReason: {
      type: String,
      default: '',
    },
    reopenCount: {
      type: Number,
      default: 0,
    },
    resolutionCycle: {
      type: Number,
      default: 1,
    },
    aiSummary: {
      type: String,
      default: '',
    },
    sourceModule: {
      type: String,
      enum: ['complaint', 'maintenance', 'hostel', 'library', 'mess', 'transport', 'emergency'],
      default: 'complaint',
    },
  },
  { timestamps: true }
);

complaintSchema.index({ title: 'text', description: 'text', locationText: 'text', building: 'text' });
complaintSchema.index({ createdAt: -1 });
complaintSchema.index({ status: 1, deadlineAt: 1 });

export default mongoose.model('Complaint', complaintSchema);
