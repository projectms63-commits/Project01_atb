const env = require('./config/env');
const app = require('./app');
const { connectPostgres, disconnectPostgres } = require('./config/postgres');
const { connectMongoDB, disconnectMongoDB } = require('./config/mongodb');
const logger = require('./utils/logger');

let server;

async function startServer() {
  const [pgOk, mongoOk] = await Promise.all([connectPostgres(), connectMongoDB()]);

  if (!pgOk) {
    logger.warn(
      'Starting API with PostgreSQL unavailable — transactional endpoints will return HTTP 503 until PostgreSQL recovers.'
    );
  }
  if (!mongoOk) {
    logger.warn(
      'Starting API with MongoDB unavailable — ready-made e-commerce remains active; custom design endpoints will return HTTP 503.'
    );
  }

  server = app.listen(env.port, () => {
    logger.info(`ARCHITHA API listening on http://localhost:${env.port}`, {
      env: env.nodeEnv,
      postgres: pgOk ? 'connected' : 'disconnected',
      mongodb: mongoOk ? 'connected' : 'disconnected',
    });
  });
}

async function gracefulShutdown(signal) {
  logger.info(`Received ${signal}. Closing server and database connections...`);
  if (server) {
    server.close(async () => {
      await Promise.allSettled([disconnectPostgres(), disconnectMongoDB()]);
      process.exit(0);
    });
  } else {
    await Promise.allSettled([disconnectPostgres(), disconnectMongoDB()]);
    process.exit(0);
  }
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

startServer();
