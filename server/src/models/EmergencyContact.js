import mongoose from 'mongoose';

const emergencyContactSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: [
        'Campus Security',
        'Medical Room',
        'Ambulance',
        'Hostel Warden',
        'Anti-Ragging Committee',
        'Student Grievance Cell',
        'Administration Office',
        'Other',
      ],
      required: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    alternatePhone: {
      type: String,
      default: '',
      trim: true,
    },
    email: {
      type: String,
      default: '',
      trim: true,
    },
    location: {
      type: String,
      default: '',
      trim: true,
    },
    availability: {
      type: String,
      default: '24/7',
      trim: true,
    },
    instructions: {
      type: String,
      default: '',
    },
    priorityOrder: {
      type: Number,
      default: 10,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model('EmergencyContact', emergencyContactSchema);
