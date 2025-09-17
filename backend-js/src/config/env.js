import 'dotenv/config';

function getNumber(value, fallback) {
  const parsed = value ? Number(value) : NaN;
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const env = {
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  PORT: getNumber(process.env.PORT, 5000),
  LOG_LEVEL: process.env.LOG_LEVEL ?? 'info',
  CORS_ORIGIN: process.env.CORS_ORIGIN ?? '*',
  GEMINI_API_KEY: process.env.GEMINI_API_KEY ?? '',
  JINA_API_KEY: process.env.JINA_API_KEY ?? '',
  REDIS_URL: process.env.REDIS_URL ?? 'redis://localhost:6379',
};


