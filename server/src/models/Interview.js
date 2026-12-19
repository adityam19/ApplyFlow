import mongoose from 'mongoose';

export const INTERVIEW_FORMATS = [
  'Phone',
  'Video',
  'Technical',
  'System Design',
  'HR',
  'On-site',
  'Take-home',
  'Other',
];

export const INTERVIEW_OUTCOMES = ['Scheduled', 'Passed', 'Failed', 'Cancelled', 'Pending'];

const interviewSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: [true, 'Application reference is required'],
      index: true,
    },
    scheduledAt: {
      type: Date,
      required: [true, 'Interview date and time is required'],
    },
    round: {
      type: String,
      required: [true, 'Interview round is required'],
      trim: true,
      maxlength: [100, 'Round name must not exceed 100 characters'],
    },
    format: {
      type: String,
      enum: INTERVIEW_FORMATS,
      default: 'Video',
    },
    interviewer: {
      type: String,
      trim: true,
      maxlength: [120, 'Interviewer name must not exceed 120 characters'],
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [3000, 'Notes must not exceed 3000 characters'],
      default: '',
    },
    outcome: {
      type: String,
      enum: INTERVIEW_OUTCOMES,
      default: 'Scheduled',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

interviewSchema.index({ userId: 1, scheduledAt: 1 });
interviewSchema.index({ userId: 1, applicationId: 1, scheduledAt: 1 });

export const Interview = mongoose.model('Interview', interviewSchema);
