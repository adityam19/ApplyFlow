import { Application } from '../models/Application.js';
import { Interview } from '../models/Interview.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { escapeRegex } from '../utils/escapeRegex.js';
import {
  createApplicationSchema,
  listApplicationsQuerySchema,
  updateApplicationSchema,
} from '../validators/applicationValidators.js';

export const listApplications = asyncHandler(async (req, res) => {
  const query = listApplicationsQuerySchema.parse(req.query);

  const filter = { userId: req.user._id };

  if (query.status && query.status !== 'All') {
    filter.status = query.status;
  }
  if (query.jobType && query.jobType !== 'All') {
    filter.jobType = query.jobType;
  }
  if (query.workMode && query.workMode !== 'All') {
    filter.workMode = query.workMode;
  }

  if (query.from || query.to) {
    filter.appliedDate = {};
    if (query.from) {
      filter.appliedDate.$gte = new Date(query.from);
    }
    if (query.to) {
      const endDate = new Date(query.to);
      endDate.setHours(23, 59, 59, 999);
      filter.appliedDate.$lte = endDate;
    }
  }

  if (query.q) {
    const safePattern = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ company: safePattern }, { position: safePattern }, { location: safePattern }];
  }

  const sortDirection = query.order === 'asc' ? 1 : -1;
  const sortObj = { [query.sort]: sortDirection, _id: -1 };
  const skip = (query.page - 1) * query.limit;

  const [applications, total] = await Promise.all([
    Application.find(filter).sort(sortObj).skip(skip).limit(query.limit).lean(),
    Application.countDocuments(filter),
  ]);

  const appIds = applications.map((a) => a._id);
  const interviewCounts = appIds.length
    ? await Interview.aggregate([
        { $match: { userId: req.user._id, applicationId: { $in: appIds } } },
        { $group: { _id: '$applicationId', count: { $sum: 1 } } },
      ])
    : [];

  const countMap = new Map(interviewCounts.map((item) => [item._id.toString(), item.count]));
  const items = applications.map((app) => ({
    ...app,
    interviewCount: countMap.get(app._id.toString()) || 0,
  }));

  return sendSuccess(res, items, 200, {
    page: query.page,
    limit: query.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.limit)),
  });
});

export const createApplication = asyncHandler(async (req, res) => {
  const payload = createApplicationSchema.parse(req.body);
  const application = await Application.create({
    ...payload,
    userId: req.user._id,
  });
  return sendSuccess(res, application, 201);
});

export const getApplicationById = asyncHandler(async (req, res) => {
  const application = await Application.findOne({
    _id: req.params.id,
    userId: req.user._id,
  }).lean();

  if (!application) {
    throw new AppError('Application not found.', 404, 'APPLICATION_NOT_FOUND');
  }

  const interviews = await Interview.find({
    userId: req.user._id,
    applicationId: application._id,
  })
    .sort({ scheduledAt: 1 })
    .lean();

  return sendSuccess(res, { ...application, interviews });
});

export const updateApplication = asyncHandler(async (req, res) => {
  const payload = updateApplicationSchema.parse(req.body);

  const application = await Application.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { $set: payload },
    { new: true, runValidators: true }
  );

  if (!application) {
    throw new AppError('Application not found.', 404, 'APPLICATION_NOT_FOUND');
  }

  return sendSuccess(res, application);
});

export const deleteApplication = asyncHandler(async (req, res) => {
  const application = await Application.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!application) {
    throw new AppError('Application not found.', 404, 'APPLICATION_NOT_FOUND');
  }

  const deletedInterviews = await Interview.deleteMany({
    userId: req.user._id,
    applicationId: application._id,
  });

  return sendSuccess(res, {
    deletedId: application._id.toString(),
    deletedInterviewsCount: deletedInterviews.deletedCount || 0,
  });
});
