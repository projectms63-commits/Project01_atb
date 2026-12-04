const mongoose = require('mongoose');
const env = require('./env');
const logger = require('../utils/logger');

let mongoConnected = false;

mongoose.connection.on('connected', () => {
  mongoConnected = true;
  logger.info('MongoDB (Mongoose) connected successfully');
});

mongoose.connection.on('disconnected', () => {
  mongoConnected = false;
  logger.warn('MongoDB disconnected');
});

mongoose.connection.on('error', (err) => {
  mongoConnected = false;
  logger.error('MongoDB connection error', { message: err.message });
});

async function connectMongoDB() {
  if (!env.mongodbUri) {
    logger.warn('MONGODB_URI not configured; running with degraded MongoDB document features');
    mongoConnected = false;
    return false;
  }
  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 20000,
    });
    mongoConnected = mongoose.connection.readyState === 1;
    return mongoConnected;
  } catch (err) {
    mongoConnected = false;
    logger.error('MongoDB initial connection failed (graceful degradation active)', {
      message: err.message,
    });
    return false;
  }
}

async function checkMongoHealth() {
  if (mongoose.connection.readyState !== 1) {
    return {
      status: 'down',
      connected: false,
      readyState: mongoose.connection.readyState,
    };
  }
  try {
    await mongoose.connection.db.admin().ping();
    mongoConnected = true;
    return { status: 'up', connected: true, readyState: 1 };
  } catch (err) {
    mongoConnected = false;
    return { status: 'down', connected: false, error: err.message };
  }
}

function isMongoConnected() {
  return mongoose.connection.readyState === 1;
}

async function disconnectMongoDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  mongoConnected = false;
}

module.exports = {
  mongoose,
  connectMongoDB,
  checkMongoHealth,
  isMongoConnected,
  disconnectMongoDB,
};
