import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { User } from '../src/models/User.js';
import { Application } from '../src/models/Application.js';
import { Interview } from '../src/models/Interview.js';

const daysFromNow = (offsetDays, hour = 11, minute = 0) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  d.setUTCHours(hour, minute, 0, 0);
  return d;
};

export const DEMO_EMAIL = process.env.DEMO_EMAIL || 'demo@applyflow.dev';
export const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'ApplyFlow#2026';

export const seedSampleData = async ({ reset = false } = {}) => {
  let user = await User.findOne({ email: DEMO_EMAIL });

  if (reset && user) {
    await Interview.deleteMany({ userId: user._id });
    await Application.deleteMany({ userId: user._id });
    await User.deleteOne({ _id: user._id });
    user = null;
  }

  if (!user) {
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
    user = await User.create({
      name: 'Demo Candidate',
      email: DEMO_EMAIL,
      passwordHash,
    });
  }

  const existingCount = await Application.countDocuments({ userId: user._id });
  if (existingCount > 0) {
    return { user, seeded: false, applications: existingCount, interviews: await Interview.countDocuments({ userId: user._id }) };
  }

  const applications = await Application.insertMany([
    {
      userId: user._id,
      company: 'Frigga Cloud Labs',
      position: 'Software Developer Intern',
      location: 'Bengaluru, India',
      jobType: 'Internship',
      workMode: 'Remote',
      appliedDate: daysFromNow(-4),
      jobUrl: 'https://example.com/jobs/frigga-sde-intern',
      salary: '₹30,000 / mo',
      status: 'Assessment',
      notes: 'Practical MERN stack assessment due in 72 hours. Focus on clean architecture and Code0 review.',
    },
    {
      userId: user._id,
      company: 'Atlassian',
      position: 'Software Engineer Intern',
      location: 'Bengaluru, India',
      jobType: 'Internship',
      workMode: 'Hybrid',
      appliedDate: daysFromNow(-18),
      jobUrl: 'https://example.com/jobs/atlassian-swe',
      salary: '₹1,20,000 / mo',
      status: 'Interview',
      notes: 'Cleared online HackerRank assessment. Technical pairing round scheduled.',
    },
    {
      userId: user._id,
      company: 'Stripe',
      position: 'Backend Engineering Intern',
      location: 'Remote (India)',
      jobType: 'Internship',
      workMode: 'Remote',
      appliedDate: daysFromNow(-27),
      jobUrl: 'https://example.com/jobs/stripe-backend',
      salary: '₹1,10,000 / mo',
      status: 'Interview',
      notes: 'Focus on API design, idempotency keys, and debugging practical Node.js services.',
    },
    {
      userId: user._id,
      company: 'Razorpay',
      position: 'Full-Stack Developer',
      location: 'Bengaluru, India',
      jobType: 'Full-time',
      workMode: 'Hybrid',
      appliedDate: daysFromNow(-42),
      jobUrl: 'https://example.com/jobs/razorpay-fs',
      salary: '₹18 LPA',
      status: 'Offer',
      notes: 'Received verbal and written offer after final hiring manager discussion.',
    },
    {
      userId: user._id,
      company: 'Linear',
      position: 'Frontend Engineer Intern',
      location: 'Remote',
      jobType: 'Internship',
      workMode: 'Remote',
      appliedDate: daysFromNow(-8),
      jobUrl: 'https://example.com/jobs/linear-fe',
      salary: '$4,000 / mo',
      status: 'Applied',
      notes: 'Emphasized React performance, keyboard accessibility, and clean component design.',
    },
    {
      userId: user._id,
      company: 'Postman',
      position: 'API Platform Intern',
      location: 'Bengaluru, India',
      jobType: 'Internship',
      workMode: 'Hybrid',
      appliedDate: daysFromNow(-60),
      jobUrl: 'https://example.com/jobs/postman-api',
      salary: '₹60,000 / mo',
      status: 'Rejected',
      notes: 'Strong technical feedback; role filled earlier in the hiring cycle.',
    },
    {
      userId: user._id,
      company: 'Vercel',
      position: 'Developer Experience Intern',
      location: 'Remote',
      jobType: 'Internship',
      workMode: 'Remote',
      appliedDate: daysFromNow(-35),
      jobUrl: 'https://example.com/jobs/vercel-dx',
      salary: '$4,500 / mo',
      status: 'Applied',
      notes: 'Submitted portfolio with Vite + Express projects and CLI tooling.',
    },
    {
      userId: user._id,
      company: 'Zoho',
      position: 'Member Technical Staff',
      location: 'Chennai, India',
      jobType: 'Full-time',
      workMode: 'On-site',
      appliedDate: daysFromNow(-85),
      jobUrl: 'https://example.com/jobs/zoho-mts',
      salary: '₹10 LPA',
      status: 'Rejected',
      notes: 'Completed aptitude round; revisit dynamic programming practice.',
    },
    {
      userId: user._id,
      company: 'Notion',
      position: 'Product Engineering Intern',
      location: 'Hyderabad, India',
      jobType: 'Internship',
      workMode: 'Hybrid',
      appliedDate: daysFromNow(-12),
      jobUrl: 'https://example.com/jobs/notion-prod',
      salary: '₹95,000 / mo',
      status: 'Assessment',
      notes: 'Take-home UI engineering exercise received.',
    },
    {
      userId: user._id,
      company: 'Freshworks',
      position: 'Junior Full-Stack Engineer',
      location: 'Pune, India',
      jobType: 'Full-time',
      workMode: 'Hybrid',
      appliedDate: daysFromNow(-110),
      jobUrl: 'https://example.com/jobs/freshworks-jr',
      salary: '₹12 LPA',
      status: 'Applied',
      notes: 'Referred by college alumnus.',
    },
  ]);

  const byCompany = new Map(applications.map((a) => [a.company, a._id]));

  const interviews = await Interview.insertMany([
    {
      userId: user._id,
      applicationId: byCompany.get('Atlassian'),
      scheduledAt: daysFromNow(2, 10, 30),
      round: 'Technical Round 2 — DSA & Code Design',
      format: 'Video',
      interviewer: 'Priya Nair',
      notes: 'Revise graphs, hash maps, and clean modular decomposition.',
      outcome: 'Scheduled',
    },
    {
      userId: user._id,
      applicationId: byCompany.get('Stripe'),
      scheduledAt: daysFromNow(5, 14, 0),
      round: 'API Integration & Debugging',
      format: 'Technical',
      interviewer: 'Marcus Chen',
      notes: 'Live Express.js debugging and REST contract design.',
      outcome: 'Scheduled',
    },
    {
      userId: user._id,
      applicationId: byCompany.get('Razorpay'),
      scheduledAt: daysFromNow(-24, 9, 30),
      round: 'Hiring Manager & Culture Fit',
      format: 'HR',
      interviewer: 'Ananya Kulkarni',
      notes: 'Discussed ownership, team collaboration, and offer timeline.',
      outcome: 'Passed',
    },
    {
      userId: user._id,
      applicationId: byCompany.get('Atlassian'),
      scheduledAt: daysFromNow(-10, 12, 0),
      round: 'Recruiter Screen',
      format: 'Phone',
      interviewer: 'Rohan Mehta',
      notes: 'Confirmed internship dates and tech stack experience.',
      outcome: 'Passed',
    },
    {
      userId: user._id,
      applicationId: byCompany.get('Postman'),
      scheduledAt: daysFromNow(-48, 11, 0),
      round: 'System Design Lite',
      format: 'System Design',
      interviewer: 'Karthik Rao',
      notes: 'Feedback: good API schema clarity, dive deeper into caching tradeoffs.',
      outcome: 'Failed',
    },
  ]);

  return {
    user,
    seeded: true,
    applications: applications.length,
    interviews: interviews.length,
  };
};

// Allow running directly from CLI: `npm run seed`
const isDirectRun = process.argv[1]?.endsWith('seed.js');
if (isDirectRun) {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEED !== 'true') {
    console.error('[Seed] Refusing to seed demo credentials in production without ALLOW_DEMO_SEED=true.');
    process.exit(1);
  }
  const reset = process.argv.includes('--reset');
  connectDatabase(env.mongodbUri)
    .then(() => seedSampleData({ reset }))
    .then((result) => {
      console.log(
        `[Seed] ${result.seeded ? 'Inserted' : 'Already present:'} ${result.applications} applications, ${result.interviews} interviews for ${DEMO_EMAIL}.`
      );
    })
    .catch((err) => {
      console.error('[Seed] Failed:', err.message);
      process.exitCode = 1;
    })
    .finally(() => disconnectDatabase());
}
