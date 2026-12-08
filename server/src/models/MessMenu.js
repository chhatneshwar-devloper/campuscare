import mongoose from 'mongoose';

const messMenuSchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      required: true,
    },
    mealType: {
      type: String,
      enum: ['Breakfast', 'Lunch', 'Snacks', 'Dinner'],
      required: true,
    },
    items: {
      type: [String],
      required: true,
    },
    timings: {
      type: String,
      required: true,
    },
    specialNote: {
      type: String,
      default: '',
    },
    hostel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hostel',
      default: null,
    },
  },
  { timestamps: true }
);

messMenuSchema.index({ day: 1, mealType: 1 });

export default mongoose.model('MessMenu', messMenuSchema);
