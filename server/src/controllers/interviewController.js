import { Application } from '../models/Application.js';
import { Interview } from '../models/Interview.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  createInterviewSchema,
  listInterviewsQuerySchema,
  updateInterviewSchema,
} from '../validators/interviewValidators.js';

export const listInterviews = asyncHandler(async (req, res) => {
  const query = listInterviewsQuerySchema.parse(req.query);
  const now = new Date();

  const filter = { userId: req.user._id };
  if (query.applicationId) {
    filter.applicationId = query.applicationId;
  }
  if (query.outcome && query.outcome !== 'All') {
    filter.outcome = query.outcome;
  }

  let sortOrder = { scheduledAt: 1 };
  if (query.scope === 'upcoming') {
    filter.scheduledAt = { $gte: now };
    filter.outcome = filter.outcome || { $nin: ['Cancelled'] };
    sortOrder = { scheduledAt: 1 };
  } else if (query.scope === 'past') {
    filter.scheduledAt = { $lt: now };
    sortOrder = { scheduledAt: -1 };
  } else {
    sortOrder = { scheduledAt: -1 };
  }

  const interviews = await Interview.find(filter)
    .populate('applicationId', 'company position status location workMode')
    .sort(sortOrder)
    .lean();

  const items = interviews.map((interview) => ({
    ...interview,
    application: interview.applicationId,
    applicationId: interview.applicationId?._id || interview.applicationId,
  }));

  return sendSuccess(res, items);
});

export const createInterview = asyncHandler(async (req, res) => {
  const payload = createInterviewSchema.parse(req.body);

  const application = await Application.findOne({
    _id: payload.applicationId,
    userId: req.user._id,
  });

  if (!application) {
    throw new AppError('Referenced application not found.', 404, 'APPLICATION_NOT_FOUND');
  }

  const interview = await Interview.create({
    ...payload,
    userId: req.user._id,
  });

  // Automatically promote Applied/Assessment applications to Interview when a round is scheduled
  if (
    ['Applied', 'Assessment'].includes(application.status) &&
    interview.outcome === 'Scheduled'
  ) {
    application.status = 'Interview';
    await application.save();
  }

  const populated = await Interview.findById(interview._id)
    .populate('applicationId', 'company position status location workMode')
    .lean();

  return sendSuccess(
    res,
    {
      ...populated,
      application: populated.applicationId,
      applicationId: populated.applicationId?._id || populated.applicationId,
    },
    201
  );
});

export const updateInterview = asyncHandler(async (req, res) => {
  const payload = updateInterviewSchema.parse(req.body);

  const interview = await Interview.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { $set: payload },
    { new: true, runValidators: true }
  )
    .populate('applicationId', 'company position status location workMode')
    .lean();

  if (!interview) {
    throw new AppError('Interview not found.', 404, 'INTERVIEW_NOT_FOUND');
  }

  return sendSuccess(res, {
    ...interview,
    application: interview.applicationId,
    applicationId: interview.applicationId?._id || interview.applicationId,
  });
});

export const deleteInterview = asyncHandler(async (req, res) => {
  const interview = await Interview.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!interview) {
    throw new AppError('Interview not found.', 404, 'INTERVIEW_NOT_FOUND');
  }

  return sendSuccess(res, { deletedId: interview._id.toString() });
});
