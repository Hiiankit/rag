import { createServer } from 'http';
import app from './app.js';
import { env } from './config/env.js';
import { logger } from './utils/logger.js';
import { initServices, autoIngestArticles } from './services/rag.js';

const port = env.PORT;

const server = createServer(app);

async function start() {
  try {
    await initServices();
    await autoIngestArticles();
    server.listen(port, () => {
      logger.info({ port }, `Server listening on port ${port}`);
    });
  } catch (err) {
    logger.error({ err }, 'Failed to start services');
    process.exit(1);
  }
}

start();

process.on('unhandledRejection', (reason) => {
  logger.error({ reason }, 'Unhandled promise rejection');
});

process.on('uncaughtException', (error) => {
  logger.error({ error }, 'Uncaught exception');
  process.exit(1);
});


