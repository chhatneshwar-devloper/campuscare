import mongoose from 'mongoose';

const hostelRoomSchema = new mongoose.Schema(
  {
    hostel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hostel',
      required: true,
      index: true,
    },
    roomNumber: {
      type: String,
      required: true,
      trim: true,
    },
    floor: {
      type: String,
      default: 'Ground',
      trim: true,
    },
    capacity: {
      type: Number,
      default: 2,
      min: 1,
    },
    occupants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    amenities: {
      type: [String],
      default: ['Bed', 'Study Table', 'Wardrobe', 'Ceiling Fan'],
    },
    status: {
      type: String,
      enum: ['available', 'occupied', 'maintenance'],
      default: 'available',
    },
  },
  { timestamps: true }
);

hostelRoomSchema.index({ hostel: 1, roomNumber: 1 }, { unique: true });

export default mongoose.model('HostelRoom', hostelRoomSchema);
