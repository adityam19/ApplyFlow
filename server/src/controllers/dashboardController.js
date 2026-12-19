import { Application, APPLICATION_STATUSES } from '../models/Application.js';
import { Interview } from '../models/Interview.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';

const buildLastSixMonths = () => {
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
    const label = date.toLocaleString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' });
    months.push({ key, label, count: 0 });
  }
  return months;
};

export const getDashboardStats = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const now = new Date();
  const sixMonthsAgo = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));

  const [
    totalApplications,
    statusAgg,
    monthlyAgg,
    totalInterviews,
    upcomingInterviewsCount,
    upcomingInterviewsRaw,
    recentApplications,
  ] = await Promise.all([
    Application.countDocuments({ userId }),
    Application.aggregate([
      { $match: { userId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Application.aggregate([
      { $match: { userId, appliedDate: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: {
            year: { $year: { date: '$appliedDate', timezone: 'UTC' } },
            month: { $month: { date: '$appliedDate', timezone: 'UTC' } },
          },
          count: { $sum: 1 },
        },
      },
    ]),
    Interview.countDocuments({ userId }),
    Interview.countDocuments({
      userId,
      scheduledAt: { $gte: now },
      outcome: { $ne: 'Cancelled' },
    }),
    Interview.find({
      userId,
      scheduledAt: { $gte: now },
      outcome: { $ne: 'Cancelled' },
    })
      .populate('applicationId', 'company position status')
      .sort({ scheduledAt: 1 })
      .limit(5)
      .lean(),
    Application.find({ userId }).sort({ appliedDate: -1, createdAt: -1 }).limit(5).lean(),
  ]);

  const statusMap = new Map(statusAgg.map((item) => [item._id, item.count]));
  const byStatus = APPLICATION_STATUSES.map((status) => ({
    status,
    count: statusMap.get(status) || 0,
  }));

  const countFor = (status) => statusMap.get(status) || 0;
  const offers = countFor('Offer');
  const rejections = countFor('Rejected');
  const activePipeline = countFor('Applied') + countFor('Assessment') + countFor('Interview');
  const offerRate = totalApplications > 0 ? Number(((offers / totalApplications) * 100).toFixed(1)) : 0;
  const rejectionRate = totalApplications > 0 ? Number(((rejections / totalApplications) * 100).toFixed(1)) : 0;

  const months = buildLastSixMonths();
  const monthLookup = new Map(
    monthlyAgg.map((item) => [
      `${item._id.year}-${String(item._id.month).padStart(2, '0')}`,
      item.count,
    ])
  );
  const monthlyTrend = months.map((m) => ({
    month: m.label,
    applications: monthLookup.get(m.key) || 0,
  }));

  const upcomingInterviews = upcomingInterviewsRaw.map((item) => ({
    ...item,
    application: item.applicationId,
    applicationId: item.applicationId?._id || item.applicationId,
  }));

  return sendSuccess(res, {
    summary: {
      totalApplications,
      activePipeline,
      inInterviewStage: countFor('Interview'),
      totalInterviews,
      upcomingInterviews: upcomingInterviewsCount,
      offers,
      rejections,
      offerRate,
      rejectionRate,
    },
    byStatus,
    monthlyTrend,
    upcomingInterviews,
    recentApplications,
  });
});
