import mongoose from 'mongoose';

const systemSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
    },
    siteName: {
      type: String,
      default: 'CampusCare',
    },
    institutionName: {
      type: String,
      default: 'CampusCare Institute of Technology (Sample Campus)',
    },
    courses: {
      type: [String],
      default: ['B.Tech CSE', 'B.Tech ECE', 'B.Tech ME', 'BCA', 'MCA', 'MBA', 'B.Sc IT'],
    },
    semesters: {
      type: [String],
      default: ['1', '2', '3', '4', '5', '6', '7', '8'],
    },
    mapCenter: {
      lat: { type: Number, default: 28.5450 },
      lng: { type: Number, default: 77.1926 },
      zoom: { type: Number, default: 17 },
    },
    slaHoursByPriority: {
      Critical: { type: Number, default: 6 },
      High: { type: Number, default: 24 },
      Medium: { type: Number, default: 72 },
      Low: { type: Number, default: 120 },
    },
    escalationRules: {
      reminderBeforeHours: { type: Number, default: 4 },
      autoEscalateOnOverdue: { type: Boolean, default: true },
      maxEscalationLevel: { type: Number, default: 3 },
    },
    aiSettings: {
      enabled: { type: Boolean, default: true },
      consentNotice: {
        type: String,
        default:
          'AI Assistance processes your complaint draft without personal identifiers to suggest categories, improve clarity, and check duplicates.',
      },
    },
  },
  { timestamps: true }
);

export default mongoose.model('SystemSettings', systemSettingsSchema);
