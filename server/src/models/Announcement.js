import mongoose from 'mongoose';

const announcementSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Announcement title is required'],
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    category: {
      type: String,
      enum: [
        'College Notice',
        'Examination Update',
        'Holiday Announcement',
        'Event Information',
        'Important Instruction',
        'Emergency Announcement',
      ],
      default: 'College Notice',
    },
    priority: {
      type: String,
      enum: ['Low', 'Normal', 'High', 'Urgent'],
      default: 'Normal',
    },
    attachmentUrl: {
      type: String,
      default: '',
    },
    attachmentName: {
      type: String,
      default: '',
    },
    publishDate: {
      type: Date,
      default: Date.now,
    },
    expiryDate: {
      type: Date,
      default: null,
    },
    targetAudience: {
      departments: { type: [String], default: [] },
      courses: { type: [String], default: [] },
      semesters: { type: [String], default: [] },
      roles: { type: [String], default: ['student', 'staff'] },
    },
    isPinned: {
      type: Boolean,
      default: false,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

announcementSchema.index({ publishDate: -1, priority: 1 });

export default mongoose.model('Announcement', announcementSchema);
