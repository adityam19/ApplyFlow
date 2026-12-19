import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { escapeRegex } from '../src/utils/escapeRegex.js';
import { clearTestDb, startTestDb, stopTestDb } from './helpers/testDb.js';

const app = createApp();

const registerAndGetAgent = async (email = 'student@example.com', name = 'Student') => {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({
    name,
    email,
    password: 'StrongPassword123!',
  });
  return { agent, res };
};

beforeAll(async () => {
  await startTestDb();
});

beforeEach(async () => {
  await clearTestDb();
});

afterAll(async () => {
  await stopTestDb();
});

describe('Utility unit tests', () => {
  it('escapes special regex characters safely', () => {
    expect(escapeRegex('C++ (Intern) [2026].*')).toBe('C\\+\\+ \\(Intern\\) \\[2026\\]\\.\\*');
  });
});

describe('Health & security headers', () => {
  it('GET /api/health returns service status and connected DB', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.database).toBe('connected');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('returns structured 404 for unknown routes', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      error: expect.objectContaining({ code: 'NOT_FOUND' }),
    });
  });

  it('rejects malformed JSON bodies cleanly with 400', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{bad-json');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });
});

describe('Authentication flow', () => {
  it('rejects disallowed CORS origins with 403', async () => {
    const res = await request(app)
      .get('/api/health')
      .set('Origin', 'https://untrusted.example.com');
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('CORS_DENIED');
  });

  it('registers a user, sets httpOnly cookie, reads /me, and logs out', async () => {
    const { agent, res } = await registerAndGetAgent();
    expect(res.status).toBe(201);
    expect(res.body.data.user.email).toBe('student@example.com');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    const setCookie = res.headers['set-cookie']?.join('; ') || '';
    expect(setCookie).toMatch(/HttpOnly/i);
    expect(setCookie).toMatch(/SameSite=Lax/i);

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.name).toBe('Student');

    const logoutRes = await agent.post('/api/auth/logout');
    expect(logoutRes.status).toBe(200);

    const afterLogout = await agent.get('/api/auth/me');
    expect(afterLogout.status).toBe(401);
  });

  it('rejects duplicate email registration with 409', async () => {
    await registerAndGetAgent('dup@example.com');
    const res = await request(app).post('/api/auth/register').send({
      name: 'Second',
      email: 'DUP@example.com',
      password: 'StrongPassword123!',
    });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_EXISTS');
  });

  it('rejects weak password and invalid credentials', async () => {
    const weakRes = await request(app).post('/api/auth/register').send({
      name: 'Short',
      email: 'short@example.com',
      password: '123',
    });
    expect(weakRes.status).toBe(400);
    expect(weakRes.body.error.code).toBe('VALIDATION_ERROR');

    await registerAndGetAgent('valid@example.com');
    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'valid@example.com',
      password: 'WrongPassword!',
    });
    expect(badLogin.status).toBe(401);
    expect(badLogin.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('blocks unauthenticated access to protected endpoints', async () => {
    expect((await request(app).get('/api/applications')).status).toBe(401);
    expect((await request(app).get('/api/interviews')).status).toBe(401);
    expect((await request(app).get('/api/dashboard/stats')).status).toBe(401);
  });
});

describe('Applications CRUD, search, filtering, validation & isolation', () => {
  it('supports full create, read, update, delete lifecycle', async () => {
    const { agent } = await registerAndGetAgent();

    const createRes = await agent.post('/api/applications').send({
      company: 'Frigga Cloud Labs',
      position: 'Software Developer Intern',
      location: 'Bengaluru',
      jobType: 'Internship',
      workMode: 'Remote',
      appliedDate: '2026-12-18',
      jobUrl: 'https://example.com/jobs/frigga',
      salary: '₹30,000 / mo',
      status: 'Applied',
      notes: 'MERN assessment',
    });
    expect(createRes.status).toBe(201);
    const id = createRes.body.data._id;

    const listRes = await agent.get('/api/applications');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);
    expect(listRes.body.meta.total).toBe(1);

    const detailRes = await agent.get(`/api/applications/${id}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.company).toBe('Frigga Cloud Labs');
    expect(detailRes.body.data.interviews).toEqual([]);

    const patchRes = await agent.patch(`/api/applications/${id}`).send({
      status: 'Assessment',
      salary: '₹35,000 / mo',
    });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.status).toBe('Assessment');
    expect(patchRes.body.data.salary).toBe('₹35,000 / mo');

    const deleteRes = await agent.delete(`/api/applications/${id}`);
    expect(deleteRes.status).toBe(200);
    expect(deleteRes.body.data.deletedId).toBe(id);

    const afterDelete = await agent.get(`/api/applications/${id}`);
    expect(afterDelete.status).toBe(404);
  });

  it('filters by status, searches safely with regex characters, sorts, and paginates', async () => {
    const { agent } = await registerAndGetAgent();

    await agent.post('/api/applications').send({
      company: 'Acme C++ Labs',
      position: 'Backend Intern',
      status: 'Applied',
      appliedDate: '2026-11-01',
    });
    await agent.post('/api/applications').send({
      company: 'Beta Cloud',
      position: 'Full-Stack Developer',
      status: 'Offer',
      appliedDate: '2026-12-01',
    });
    await agent.post('/api/applications').send({
      company: 'Gamma Systems',
      position: 'Frontend Engineer',
      status: 'Interview',
      appliedDate: '2026-12-10',
    });

    // Safe regex search
    const searchRes = await agent.get('/api/applications?q=C%2B%2B');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data).toHaveLength(1);
    expect(searchRes.body.data[0].company).toBe('Acme C++ Labs');

    // Status filter
    const offerRes = await agent.get('/api/applications?status=Offer');
    expect(offerRes.body.data).toHaveLength(1);
    expect(offerRes.body.data[0].company).toBe('Beta Cloud');

    // Pagination + sort
    const page1 = await agent.get('/api/applications?limit=2&page=1&sort=company&order=asc');
    expect(page1.body.data.map((a) => a.company)).toEqual(['Acme C++ Labs', 'Beta Cloud']);
    expect(page1.body.meta).toEqual({ page: 1, limit: 2, total: 3, totalPages: 2 });

    const page2 = await agent.get('/api/applications?limit=2&page=2&sort=company&order=asc');
    expect(page2.body.data.map((a) => a.company)).toEqual(['Gamma Systems']);
  });

  it('rejects invalid ObjectIds, unsafe URLs, empty updates, and reversed date ranges', async () => {
    const { agent } = await registerAndGetAgent();

    expect((await agent.get('/api/applications/not-an-id')).status).toBe(400);

    const badUrl = await agent.post('/api/applications').send({
      company: 'Evil Co',
      position: 'Tester',
      jobUrl: 'javascript:alert(1)',
    });
    expect(badUrl.status).toBe(400);
    expect(badUrl.body.error.code).toBe('VALIDATION_ERROR');

    const created = await agent.post('/api/applications').send({
      company: 'Good Co',
      position: 'Engineer',
    });
    const emptyPatch = await agent.patch(`/api/applications/${created.body.data._id}`).send({});
    expect(emptyPatch.status).toBe(400);

    const badRange = await agent.get('/api/applications?from=2026-12-20&to=2026-12-01');
    expect(badRange.status).toBe(400);
  });

  it('enforces strict per-user data isolation', async () => {
    const { agent: userA } = await registerAndGetAgent('a@example.com', 'User A');
    const { agent: userB } = await registerAndGetAgent('b@example.com', 'User B');

    const createdA = await userA.post('/api/applications').send({
      company: 'SecretCorp',
      position: 'Private Role',
    });
    const idA = createdA.body.data._id;

    expect((await userB.get(`/api/applications/${idA}`)).status).toBe(404);
    expect((await userB.patch(`/api/applications/${idA}`).send({ status: 'Rejected' })).status).toBe(404);
    expect((await userB.delete(`/api/applications/${idA}`)).status).toBe(404);

    const intAttempt = await userB.post('/api/interviews').send({
      applicationId: idA,
      scheduledAt: new Date(Date.now() + 86400000).toISOString(),
      round: 'Sneaky Round',
    });
    expect(intAttempt.status).toBe(404);
  });
});

describe('Interviews & Dashboard aggregations', () => {
  it('links interviews, updates status, computes real stats, and cascades deletion', async () => {
    const { agent } = await registerAndGetAgent();

    const appRes = await agent.post('/api/applications').send({
      company: 'Atlassian',
      position: 'SWE Intern',
      status: 'Applied',
      appliedDate: new Date().toISOString(),
    });
    const appId = appRes.body.data._id;

    await agent.post('/api/applications').send({
      company: 'Razorpay',
      position: 'Full-Stack Dev',
      status: 'Offer',
      appliedDate: new Date().toISOString(),
    });

    await agent.post('/api/applications').send({
      company: 'Zoho',
      position: 'MTS',
      status: 'Rejected',
      appliedDate: new Date().toISOString(),
    });

    const futureDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
    const pastDate = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString();

    const upInt = await agent.post('/api/interviews').send({
      applicationId: appId,
      scheduledAt: futureDate,
      round: 'Technical Round 1',
      format: 'Video',
      interviewer: 'Priya',
      outcome: 'Scheduled',
    });
    expect(upInt.status).toBe(201);

    // Application automatically promoted from Applied -> Interview
    const refreshedApp = await agent.get(`/api/applications/${appId}`);
    expect(refreshedApp.body.data.status).toBe('Interview');
    expect(refreshedApp.body.data.interviews).toHaveLength(1);

    await agent.post('/api/interviews').send({
      applicationId: appId,
      scheduledAt: pastDate,
      round: 'Phone Screen',
      format: 'Phone',
      outcome: 'Passed',
    });

    const upcoming = await agent.get('/api/interviews?scope=upcoming');
    expect(upcoming.body.data).toHaveLength(1);
    expect(upcoming.body.data[0].round).toBe('Technical Round 1');

    const past = await agent.get('/api/interviews?scope=past');
    expect(past.body.data).toHaveLength(1);
    expect(past.body.data[0].round).toBe('Phone Screen');

    const statsRes = await agent.get('/api/dashboard/stats');
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.data.summary).toMatchObject({
      totalApplications: 3,
      activePipeline: 1,
      inInterviewStage: 1,
      totalInterviews: 2,
      upcomingInterviews: 1,
      offers: 1,
      rejections: 1,
      offerRate: 33.3,
      rejectionRate: 33.3,
    });
    expect(statsRes.body.data.monthlyTrend).toHaveLength(6);

    // Delete parent application and verify cascade cleanup + dashboard refresh
    const delRes = await agent.delete(`/api/applications/${appId}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.data.deletedInterviewsCount).toBe(2);

    const afterStats = await agent.get('/api/dashboard/stats');
    expect(afterStats.body.data.summary.totalApplications).toBe(2);
    expect(afterStats.body.data.summary.totalInterviews).toBe(0);
    expect(afterStats.body.data.summary.upcomingInterviews).toBe(0);
  });
});
