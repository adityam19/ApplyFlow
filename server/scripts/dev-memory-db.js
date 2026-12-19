/**
 * Zero-install local preview runner using mongodb-memory-server.
 * Ideal for fresh machines without a local mongod or MongoDB Atlas URI.
 * Data lives in memory for the duration of the process (never touches real DBs).
 *
 * Pass --seed to populate sample demo data on startup.
 */
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { DEMO_EMAIL, DEMO_PASSWORD, seedSampleData } from './seed.js';

const shouldSeed = process.argv.includes('--seed');

const main = async () => {
  const mongod = await MongoMemoryServer.create({
    instance: { dbName: 'applyflow_dev' },
  });
  const uri = mongod.getUri();

  await connectDatabase(uri);
  console.log(`[ApplyFlow Dev-Memory] In-memory MongoDB running at ${uri}`);

  if (shouldSeed) {
    const result = await seedSampleData();
    console.log(
      `[ApplyFlow Dev-Memory] Seeded ${result.applications} applications & ${result.interviews} interviews.`
    );
    console.log(`[ApplyFlow Dev-Memory] Demo login -> ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
  }

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`[ApplyFlow Dev-Memory] API running on http://localhost:${env.port}`);
  });

  const shutdown = async () => {
    console.log('\n[ApplyFlow Dev-Memory] Shutting down...');
    server.close(async () => {
      await disconnectDatabase();
      await mongod.stop();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
};

main().catch((err) => {
  console.error('[ApplyFlow Dev-Memory] Failed:', err);
  process.exit(1);
});
