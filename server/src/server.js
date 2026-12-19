import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { assertRequiredEnv, env } from './config/env.js';

const startServer = async () => {
  assertRequiredEnv();

  await connectDatabase(env.mongodbUri);
  console.log('[ApplyFlow] Connected to MongoDB.');

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`[ApplyFlow] API running on http://localhost:${env.port} (${env.nodeEnv})`);
  });

  const shutdown = async (signal) => {
    console.log(`\n[ApplyFlow] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 5000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
};

startServer().catch((error) => {
  console.error('[ApplyFlow] Failed to start server:', error.message);
  process.exit(1);
});
