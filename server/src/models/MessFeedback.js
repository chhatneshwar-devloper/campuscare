import mongoose from 'mongoose';

const messFeedbackSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    hostel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hostel',
      default: null,
    },
    mealType: {
      type: String,
      enum: ['Breakfast', 'Lunch', 'Snacks', 'Dinner'],
      required: true,
    },
    date: {
      type: Date,
      default: Date.now,
    },
    foodQualityRating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    hygieneRating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    tasteRating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    suggestions: {
      type: String,
      default: '',
      maxlength: 1000,
    },
  },
  { timestamps: true }
);

messFeedbackSchema.index({ createdAt: -1, mealType: 1 });

export default mongoose.model('MessFeedback', messFeedbackSchema);
