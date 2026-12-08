import mongoose from 'mongoose';

const hostelSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ['Boys', 'Girls', 'Co-Ed'],
      required: true,
    },
    wardenName: {
      type: String,
      required: true,
      trim: true,
    },
    wardenPhone: {
      type: String,
      required: true,
      trim: true,
    },
    wardenEmail: {
      type: String,
      default: '',
      trim: true,
    },
    totalRooms: {
      type: Number,
      default: 0,
    },
    facilities: {
      type: [String],
      default: [],
    },
    rules: {
      type: [String],
      default: [],
    },
    address: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

export default mongoose.model('Hostel', hostelSchema);
