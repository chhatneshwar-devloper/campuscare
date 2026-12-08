import mongoose from 'mongoose';

const complaintHistorySchema = new mongoose.Schema(
  {
    complaint: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      required: true,
      index: true,
    },
    action: {
      type: String,
      required: true,
    },
    fromStatus: {
      type: String,
      default: '',
    },
    toStatus: {
      type: String,
      default: '',
    },
    note: {
      type: String,
      default: '',
      maxlength: 2000,
    },
    isInternal: {
      type: Boolean,
      default: false,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    actorRole: {
      type: String,
      default: 'system',
    },
    actorLabel: {
      type: String,
      default: 'System',
    },
    attachments: {
      type: [
        {
          url: String,
          originalName: String,
          resourceType: String,
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

complaintHistorySchema.index({ complaint: 1, createdAt: 1 });

export default mongoose.model('ComplaintHistory', complaintHistorySchema);
