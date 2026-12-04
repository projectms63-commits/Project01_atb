const { PrismaClient } = require('@prisma/client');
const logger = require('../utils/logger');

const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});

let pgConnected = false;

async function connectPostgres() {
  try {
    await prisma.$connect();
    await prisma.$queryRawUnsafe('SELECT 1');
    pgConnected = true;
    logger.info('PostgreSQL (Prisma) connected successfully');
    return true;
  } catch (err) {
    pgConnected = false;
    logger.error('PostgreSQL connection failed', { message: err.message });
    return false;
  }
}

async function checkPostgresHealth() {
  try {
    await prisma.$queryRawUnsafe('SELECT 1');
    pgConnected = true;
    return { status: 'up', connected: true };
  } catch (err) {
    pgConnected = false;
    return { status: 'down', connected: false, error: err.message };
  }
}

function isPostgresConnected() {
  return pgConnected;
}

async function disconnectPostgres() {
  await prisma.$disconnect();
  pgConnected = false;
}

module.exports = {
  prisma,
  connectPostgres,
  checkPostgresHealth,
  isPostgresConnected,
  disconnectPostgres,
};
