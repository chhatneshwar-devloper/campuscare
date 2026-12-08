import mongoose from 'mongoose';

const timetableSchema = new mongoose.Schema(
  {
    course: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    semester: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    section: {
      type: String,
      default: 'A',
      trim: true,
      index: true,
    },
    day: {
      type: String,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      required: true,
      index: true,
    },
    subjectName: {
      type: String,
      required: true,
      trim: true,
    },
    subjectCode: {
      type: String,
      trim: true,
      default: '',
    },
    teacherName: {
      type: String,
      required: true,
      trim: true,
    },
    classroomNumber: {
      type: String,
      required: true,
      trim: true,
    },
    startTime: {
      type: String,
      required: true,
      trim: true,
    },
    endTime: {
      type: String,
      required: true,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

timetableSchema.index({ course: 1, semester: 1, section: 1, day: 1 });

export default mongoose.model('Timetable', timetableSchema);
