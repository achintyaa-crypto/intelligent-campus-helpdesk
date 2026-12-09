import app from './app.js';
import env, { validateEnv } from './config/env.js';
import connectDB from './config/db.js';
import { initSLACron } from './services/slaService.js';
import logger from './utils/logger.js';

// Handle uncaught synchronous exceptions
process.on('uncaughtException', (err) => {
  logger.error(`Uncaught Exception: ${err.message}`);
  console.error(err);
  process.exit(1);
});

// Initialize database, cron workers, and start listening
const startServer = async () => {
  try {
    // 1. Assert and validate required environment configuration
    validateEnv();

    // 2. Connect to MongoDB (Atlas / Local with dev memory fallback) & seed initial data
    await connectDB();

    // 3. Initialize automated SLA tracking cron engine
    initSLACron();

    // 4. Start Express HTTP Server
    const server = app.listen(env.PORT, () => {
      logger.info(
        `🚀 Campus Helpdesk Server running in [${env.NODE_ENV}] mode on port ${env.PORT} -> http://localhost:${env.PORT}`
      );
      logger.info(`🔍 Health check: http://localhost:${env.PORT}/api/health`);
    });

    // Graceful Shutdown Handler
    const shutdown = (signal) => {
      logger.warn(`${signal} received. Closing HTTP server gracefully...`);
      server.close(() => {
        logger.info('HTTP server closed.');
        process.exit(0);
      });

      setTimeout(() => {
        logger.error('Forcefully terminating process after timeout.');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

    // Handle asynchronous unhandled promise rejections
    process.on('unhandledRejection', (err) => {
      logger.error(`Unhandled Rejection: ${err.message}`);
      console.error(err);
      server.close(() => {
        process.exit(1);
      });
    });
  } catch (error) {
    logger.error(`Server initialization failure: ${error.message}`);
    process.exit(1);
  }
};

startServer();
