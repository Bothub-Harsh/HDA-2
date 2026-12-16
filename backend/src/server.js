const app = require('./app');
const env = require('./config/env');
const { sequelize } = require('./models');
const logger = require('./utils/logger');

let server;

async function startServer() {
  try {
    await sequelize.authenticate();
    logger.info('PostgreSQL connection established successfully', {
      host: env.db.host,
      database: env.db.name,
      storageDriver: env.storage.driver,
    });

    server = app.listen(env.port, () => {
      logger.info(`${env.appName} API server listening`, {
        port: env.port,
        env: env.nodeEnv,
      });
    });
  } catch (err) {
    logger.error('Failed to start server', { error: err.message });
    process.exit(1);
  }
}

async function shutdown(signal) {
  logger.info(`Received ${signal}, shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await sequelize.close();
      logger.info('HTTP server and database pool closed.');
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

startServer();
