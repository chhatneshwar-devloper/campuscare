import mongoose from 'mongoose';
import { MAINTENANCE_TYPES, PRIORITIES } from '../constants/domain.js';

const maintenanceRequestSchema = new mongoose.Schema(
  {
    requestCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    equipmentType: {
      type: String,
      enum: MAINTENANCE_TYPES,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    building: {
      type: String,
      required: true,
      trim: true,
    },
    floorRoom: {
      type: String,
      default: '',
      trim: true,
    },
    priority: {
      type: String,
      enum: PRIORITIES,
      default: 'Medium',
    },
    images: {
      type: [{ url: String, originalName: String }],
      default: [],
    },
    status: {
      type: String,
      enum: ['Submitted', 'Assigned', 'In Progress', 'Resolved', 'Rejected'],
      default: 'Submitted',
      index: true,
    },
    assignedStaff: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    linkedComplaint: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      default: null,
    },
    resolutionNotes: {
      type: String,
      default: '',
    },
    resolutionProof: {
      type: [{ url: String, originalName: String }],
      default: [],
    },
  },
  { timestamps: true }
);

export default mongoose.model('MaintenanceRequest', maintenanceRequestSchema);
