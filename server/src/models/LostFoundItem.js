import mongoose from 'mongoose';

const claimSchema = new mongoose.Schema(
  {
    claimant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    message: {
      type: String,
      required: true,
      maxlength: 1000,
    },
    verificationDetail: {
      type: String,
      required: true,
      maxlength: 1000,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

const lostFoundItemSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['lost', 'found'],
      required: true,
      index: true,
    },
    itemName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    category: {
      type: String,
      enum: ['Electronics', 'ID / Documents', 'Books / Stationery', 'Wallet / Keys', 'Clothing', 'Accessories', 'Other'],
      default: 'Other',
      index: true,
    },
    location: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    itemDate: {
      type: Date,
      required: true,
    },
    imageUrl: {
      type: String,
      default: '',
    },
    contactMethod: {
      type: String,
      enum: ['Platform Relay', 'Security Desk', 'Student Welfare Office'],
      default: 'Platform Relay',
    },
    status: {
      type: String,
      enum: ['Open', 'Claimed', 'Returned'],
      default: 'Open',
      index: true,
    },
    moderationStatus: {
      type: String,
      enum: ['approved', 'pending', 'hidden'],
      default: 'approved',
      index: true,
    },
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    claims: {
      type: [claimSchema],
      default: [],
    },
  },
  { timestamps: true }
);

lostFoundItemSchema.index({ itemName: 'text', description: 'text', location: 'text' });

export default mongoose.model('LostFoundItem', lostFoundItemSchema);
