import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Plus,
  TrendingUp,
  XCircle,
  ArrowRight,
  Clock,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { applicationsApi, dashboardApi } from '../api/services.js';
import { getErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { STATUS_STYLES } from '../utils/constants.js';
import { formatDate, formatDateTime, formatRelativeCountdown } from '../utils/formatters.js';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { ApplicationModal } from '../components/ApplicationModal.jsx';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/States.jsx';

const StatCard = ({ title, value, subtitle, icon: Icon, tone }) => {
  const tones = {
    indigo: 'bg-indigo-50 text-indigo-600',
    sky: 'bg-sky-50 text-sky-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    rose: 'bg-rose-50 text-rose-600',
  };
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs hover:border-slate-300/80 transition-colors flex flex-col justify-between h-full">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13px] font-medium text-slate-500 leading-snug">{title}</p>
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>
          <Icon className="h-[18px] w-[18px]" />
        </div>
      </div>
      <div className="mt-3">
        <p className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums leading-none">{value}</p>
        {subtitle && <p className="mt-1.5 text-xs text-slate-500 tabular-nums leading-snug">{subtitle}</p>}
      </div>
    </div>
  );
};

export const DashboardPage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const loadStats = useCallback(async () => {
    setError('');
    try {
      const data = await dashboardApi.getStats();
      setStats(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load dashboard metrics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const handleCreateApplication = async (payload) => {
    await applicationsApi.create(payload);
    toast.success(`Added ${payload.company} — ${payload.position}`);
    await loadStats();
  };

  if (loading) {
    return <LoadingSpinner label="Loading your placement dashboard..." />;
  }

  const summary = stats?.summary || {
    totalApplications: 0,
    activePipeline: 0,
    inInterviewStage: 0,
    totalInterviews: 0,
    upcomingInterviews: 0,
    offers: 0,
    rejections: 0,
    offerRate: 0,
    rejectionRate: 0,
  };

  const firstName = user?.name?.split(' ')[0] || 'there';

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Here is your live application pipeline and upcoming interview schedule.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          Add Application
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadStats} />}

      {!stats && error ? null : (
        <>
          {/* KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <StatCard
          title="Total Applications"
          value={summary.totalApplications}
          subtitle={`${summary.activePipeline} active in pipeline`}
          icon={Briefcase}
          tone="indigo"
        />
        <StatCard
          title="Interview Stage"
          value={summary.inInterviewStage}
          subtitle={`${summary.totalInterviews} total rounds logged`}
          icon={TrendingUp}
          tone="sky"
        />
        <StatCard
          title="Upcoming Interviews"
          value={summary.upcomingInterviews}
          subtitle="Scheduled & active"
          icon={CalendarClock}
          tone="amber"
        />
        <StatCard
          title="Offers"
          value={summary.offers}
          subtitle={`${summary.offerRate}% conversion rate`}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title="Rejections"
          value={summary.rejections}
          subtitle={`${summary.rejectionRate}% of total`}
          icon={XCircle}
          tone="rose"
        />
      </div>

      {summary.totalApplications === 0 && !error ? (
        <EmptyState
          icon={Briefcase}
          title="Your pipeline is empty"
          description="Add your first job or internship application to unlock live charts, status breakdowns, and interview tracking."
          action={
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Add your first application
            </button>
          }
        />
      ) : (
        <>
          {/* Charts row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <div className="mb-4">
                <h2 className="text-base font-semibold text-slate-900">Applications by Status</h2>
                <p className="text-xs text-slate-500 mt-0.5">Live count across every hiring stage</p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={stats?.byStatus || []}
                    margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis
                      dataKey="status"
                      tick={{ fontSize: 12, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 12, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: '#f1f5f9' }}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                        boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" name="Applications" radius={[6, 6, 0, 0]} maxBarSize={48}>
                      {(stats?.byStatus || []).map((entry) => (
                        <Cell
                          key={entry.status}
                          fill={STATUS_STYLES[entry.status]?.chart || '#4f46e5'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <div className="mb-4">
                <h2 className="text-base font-semibold text-slate-900">6-Month Activity Trend</h2>
                <p className="text-xs text-slate-500 mt-0.5">Applications submitted per month (UTC)</p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={stats?.monthlyTrend || []}
                    margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="applyflowArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis
                      dataKey="month"
                      tick={{ fontSize: 12, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 12, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                        boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="applications"
                      name="Applications"
                      stroke="#4f46e5"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#applyflowArea)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Lists row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Applications */}
            <section className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden shadow-xs">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Recent Applications</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Latest 5 roles added to your tracker</p>
                </div>
                <Link
                  to="/applications"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  View all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <ul className="divide-y divide-slate-100">
                {(stats?.recentApplications || []).map((app) => (
                  <li key={app._id}>
                    <Link
                      to={`/applications/${app._id}`}
                      className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-slate-50/80 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {app.company}
                        </p>
                        <p className="truncate text-xs text-slate-500 mt-0.5">
                          {app.position} · {formatDate(app.appliedDate)}
                        </p>
                      </div>
                      <StatusBadge status={app.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            {/* Upcoming Interviews */}
            <section className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden shadow-xs">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Upcoming Interviews</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Next scheduled rounds across companies</p>
                </div>
                <Link
                  to="/interviews"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Manage <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {(stats?.upcomingInterviews || []).length === 0 ? (
                <div className="px-5 py-10 text-center text-sm text-slate-500">
                  No upcoming interviews scheduled right now.{' '}
                  <Link to="/interviews" className="font-semibold text-indigo-600 hover:text-indigo-700">
                    Schedule one
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {stats.upcomingInterviews.map((interview) => (
                    <li key={interview._id}>
                      <Link
                        to={`/applications/${interview.applicationId}`}
                        className="flex items-start justify-between gap-4 px-5 py-3.5 hover:bg-slate-50/80 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {interview.application?.company || 'Application'} — {interview.round}
                          </p>
                          <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                            <Clock className="h-3.5 w-3.5 shrink-0" />
                            {formatDateTime(interview.scheduledAt)} · {interview.format}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-200/80 tabular-nums">
                          {formatRelativeCountdown(interview.scheduledAt)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
        </>
      )}

      <ApplicationModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreateApplication}
      />
    </div>
  );
};
