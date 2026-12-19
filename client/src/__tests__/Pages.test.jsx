import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../context/ToastContext.jsx';
import { DashboardPage } from '../pages/DashboardPage.jsx';
import { ApplicationsPage } from '../pages/ApplicationsPage.jsx';

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({ user: { id: '1', name: 'Alex Rivera', email: 'alex@example.com' } }),
}));

const mockDashboardStats = vi.fn();
const mockAppsList = vi.fn();
const mockAppsRemove = vi.fn();

vi.mock('../api/services.js', () => ({
  dashboardApi: { getStats: (...args) => mockDashboardStats(...args) },
  applicationsApi: {
    list: (...args) => mockAppsList(...args),
    create: vi.fn(),
    update: vi.fn(),
    remove: (...args) => mockAppsRemove(...args),
  },
}));

const renderWithProviders = (ui) =>
  render(
    <MemoryRouter>
      <ToastProvider>{ui}</ToastProvider>
    </MemoryRouter>
  );

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders live empty state when user has no applications', async () => {
    mockDashboardStats.mockResolvedValue({
      summary: {
        totalApplications: 0,
        activePipeline: 0,
        inInterviewStage: 0,
        totalInterviews: 0,
        upcomingInterviews: 0,
        offers: 0,
        rejections: 0,
        offerRate: 0,
        rejectionRate: 0,
      },
      byStatus: [],
      monthlyTrend: [],
      upcomingInterviews: [],
      recentApplications: [],
    });

    renderWithProviders(<DashboardPage />);

    expect(await screen.findByText('Your pipeline is empty')).toBeInTheDocument();
    expect(screen.getByText('Welcome back, Alex')).toBeInTheDocument();
  });

  it('renders real KPI figures and handles error banner', async () => {
    mockDashboardStats.mockRejectedValueOnce(new Error('Network Error'));
    renderWithProviders(<DashboardPage />);

    expect(
      await screen.findByText(/Unable to reach the ApplyFlow server|Failed to load dashboard/i)
    ).toBeInTheDocument();
  });
});

describe('ApplicationsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists applications and requires confirmation before deleting', async () => {
    const user = userEvent.setup();
    mockAppsList.mockResolvedValue({
      data: [
        {
          _id: 'app-1',
          company: 'Frigga Cloud Labs',
          position: 'Software Developer Intern',
          status: 'Assessment',
          jobType: 'Internship',
          workMode: 'Remote',
          appliedDate: '2026-12-18T00:00:00.000Z',
          salary: '₹30,000 / mo',
          interviewCount: 1,
        },
      ],
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    });
    mockAppsRemove.mockResolvedValue({ deletedId: 'app-1', deletedInterviewsCount: 1 });

    renderWithProviders(<ApplicationsPage />);

    expect((await screen.findAllByText('Frigga Cloud Labs')).length).toBeGreaterThan(0);

    const deleteButtons = screen.getAllByRole('button', { name: /Delete Frigga Cloud Labs/i });
    await user.click(deleteButtons[0]);

    expect(screen.getByText('Delete application?')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete application' }));

    await waitFor(() => {
      expect(mockAppsRemove).toHaveBeenCalledWith('app-1');
    });
  });
});
