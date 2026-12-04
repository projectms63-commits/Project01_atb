const { isPostgresConnected } = require('../config/postgres');
const { isMongoConnected } = require('../config/mongodb');
const { AppError } = require('./errorHandler');

function requirePostgres(req, res, next) {
  if (!isPostgresConnected()) {
    return next(
      new AppError(
        'Primary database (PostgreSQL) is temporarily unavailable. Please retry shortly.',
        503
      )
    );
  }
  next();
}

function requireMongo(req, res, next) {
  if (!isMongoConnected()) {
    return next(
      new AppError(
        'Design document service (MongoDB) is temporarily unavailable. Ready-made shopping remains operational.',
        503
      )
    );
  }
  next();
}

module.exports = {
  requirePostgres,
  requireMongo,
};
