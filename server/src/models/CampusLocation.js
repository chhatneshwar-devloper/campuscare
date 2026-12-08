import mongoose from 'mongoose';

const campusLocationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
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
      enum: ['Academic', 'Hostel', 'Library', 'Sports', 'Utility', 'Transport', 'Admin', 'Medical', 'Other'],
      default: 'Academic',
    },
    building: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    floors: {
      type: [String],
      default: ['Ground', '1st Floor', '2nd Floor'],
    },
    isPublic: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model('CampusLocation', campusLocationSchema);
