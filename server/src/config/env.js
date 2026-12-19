import dotenv from 'dotenv';

dotenv.config();

const parseOrigins = (value) => {
  if (!value) return ['http://localhost:5173', 'http://127.0.0.1:5173'];
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5001,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/applyflow',
  jwtSecret: process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'dev-only-change-me-in-production-applyflow-secret'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigins: parseOrigins(process.env.CLIENT_ORIGIN),
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  rateLimitMax: Number(process.env.RATE_LIMIT_MAX) || 300,
  authRateLimitMax: Number(process.env.AUTH_RATE_LIMIT_MAX) || 30,
};

export const assertRequiredEnv = () => {
  if (env.nodeEnv === 'production' && !env.jwtSecret) {
    throw new Error('JWT_SECRET must be set in production.');
  }
  if (!env.mongodbUri) {
    throw new Error('MONGODB_URI must be set.');
  }
};
