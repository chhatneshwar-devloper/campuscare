import mongoose from 'mongoose';

const feedbackSchema = new mongoose.Schema(
  {
    complaint: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      required: true,
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    resolutionCycle: {
      type: Number,
      default: 1,
    },
    overallRating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    resolutionQuality: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    staffBehaviour: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    timeSatisfaction: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    wasSolved: {
      type: Boolean,
      required: true,
    },
    writtenFeedback: {
      type: String,
      default: '',
      maxlength: 2000,
    },
  },
  { timestamps: true }
);

feedbackSchema.index({ complaint: 1, resolutionCycle: 1 }, { unique: true });

export default mongoose.model('Feedback', feedbackSchema);
