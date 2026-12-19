import mongoose from 'mongoose';

export const APPLICATION_STATUSES = ['Applied', 'Assessment', 'Interview', 'Offer', 'Rejected'];
export const JOB_TYPES = ['Full-time', 'Internship', 'Part-time', 'Contract'];
export const WORK_MODES = ['On-site', 'Hybrid', 'Remote'];

const applicationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: [120, 'Company name must not exceed 120 characters'],
    },
    position: {
      type: String,
      required: [true, 'Position title is required'],
      trim: true,
      maxlength: [140, 'Position title must not exceed 140 characters'],
    },
    location: {
      type: String,
      trim: true,
      maxlength: [120, 'Location must not exceed 120 characters'],
      default: '',
    },
    jobType: {
      type: String,
      enum: JOB_TYPES,
      default: 'Full-time',
    },
    workMode: {
      type: String,
      enum: WORK_MODES,
      default: 'Hybrid',
    },
    appliedDate: {
      type: Date,
      required: [true, 'Application date is required'],
      default: Date.now,
    },
    jobUrl: {
      type: String,
      trim: true,
      maxlength: [500, 'Job URL must not exceed 500 characters'],
      default: '',
    },
    salary: {
      type: String,
      trim: true,
      maxlength: [80, 'Salary / package must not exceed 80 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: 'Applied',
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [3000, 'Notes must not exceed 3000 characters'],
      default: '',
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

applicationSchema.index({ userId: 1, status: 1, appliedDate: -1 });
applicationSchema.index({ userId: 1, company: 1, position: 1 });

export const Application = mongoose.model('Application', applicationSchema);
