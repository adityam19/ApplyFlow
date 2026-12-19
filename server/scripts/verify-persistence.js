/**
 * Verifies real persistent MongoDB connectivity and data survival across disconnect/reconnect.
 * Uses a unique temporary test account and cleans up its own records afterward so real user data
 * is never modified or deleted.
 *
 * Usage:
 *   npm --prefix server run verify:db
 *   (requires MONGODB_URI set in server/.env or the environment)
 */
import crypto from 'node:crypto';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { User } from '../src/models/User.js';
import { Application } from '../src/models/Application.js';
import { Interview } from '../src/models/Interview.js';

const main = async () => {
  const uri = env.mongodbUri;
  if (!uri) {
    throw new Error('MONGODB_URI is not set. Configure server/.env first.');
  }

  const tag = crypto.randomBytes(6).toString('hex');
  const tempEmail = `persistence-check-${tag}@applyflow.invalid`;
  let userId = null;

  try {
    console.log('[Verify-DB] Step 1: Connecting to configured MongoDB...');
    await connectDatabase(uri);

    const user = await User.create({
      name: 'Persistence Check',
      email: tempEmail,
      passwordHash: 'not-a-real-login-hash',
    });
    userId = user._id;

    const app = await Application.create({
      userId,
      company: `Persistence Test ${tag}`,
      position: 'Verification Role',
      status: 'Applied',
      appliedDate: new Date(),
    });

    const interview = await Interview.create({
      userId,
      applicationId: app._id,
      scheduledAt: new Date(Date.now() + 86400000),
      round: 'Persistence Round',
      format: 'Video',
      outcome: 'Scheduled',
    });

    console.log('[Verify-DB] Step 2: Disconnecting to simulate restart...');
    await disconnectDatabase();

    console.log('[Verify-DB] Step 3: Reconnecting and reading back records...');
    await connectDatabase(uri);

    const foundApp = await Application.findOne({ _id: app._id, userId }).lean();
    const foundInterview = await Interview.findOne({ _id: interview._id, userId }).lean();

    if (!foundApp || !foundInterview) {
      throw new Error('Persisted records were NOT found after reconnect.');
    }

    console.log('[Verify-DB] PASS: Application and Interview survived disconnect/reconnect.');
  } finally {
    if (userId) {
      await Interview.deleteMany({ userId }).catch(() => {});
      await Application.deleteMany({ userId }).catch(() => {});
      await User.deleteOne({ _id: userId }).catch(() => {});
      console.log('[Verify-DB] Cleanup: Removed temporary test records.');
    }
    await disconnectDatabase().catch(() => {});
  }
};

main().catch((err) => {
  console.error('[Verify-DB] FAIL:', err.message);
  process.exit(1);
});
