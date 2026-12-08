import mongoose from 'mongoose';

const stopSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    pickupTime: { type: String, required: true, trim: true },
    landmark: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const busRouteSchema = new mongoose.Schema(
  {
    busNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    routeName: {
      type: String,
      required: true,
      trim: true,
    },
    driverName: {
      type: String,
      required: true,
      trim: true,
    },
    driverPhone: {
      type: String,
      required: true,
      trim: true,
    },
    capacity: {
      type: Number,
      default: 45,
    },
    stops: {
      type: [stopSchema],
      default: [],
    },
    scheduleNotes: {
      type: String,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model('BusRoute', busRouteSchema);
