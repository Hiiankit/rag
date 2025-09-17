import { logger } from '../utils/logger.js';

export function errorHandler(err, req, res, next) {
  const statusCode = err?.statusCode || 500;
  const message = err?.message || 'Internal Server Error';
  logger.error({ err }, 'Request failed');
  res.status(statusCode).json({ error: message });
}


