const logger = require('../utils/logger');

class AppError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function notFoundHandler(req, res, next) {
  next(new AppError(`Endpoint not found: ${req.method} ${req.originalUrl}`, 404));
}

function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details || null;

  // Zod validation error
  if (err.name === 'ZodError') {
    statusCode = 400;
    message = 'Validation failed';
    details = err.errors.map((e) => ({
      field: e.path.join('.'),
      message: e.message,
    }));
  }

  // Prisma known request errors
  if (err.code === 'P2002') {
    statusCode = 409;
    const fields = err.meta?.target ? err.meta.target.join(', ') : 'field';
    message = `A record with that ${fields} already exists.`;
  } else if (err.code === 'P2025') {
    statusCode = 404;
    message = 'The requested record was not found.';
  } else if (err.code === 'P2003') {
    statusCode = 400;
    message = 'Related record constraint failed.';
  } else if (err.name === 'PrismaClientInitializationError') {
    statusCode = 503;
    message = 'Primary transactional database (PostgreSQL) is currently unavailable.';
  }

  // Mongoose validation / cast errors
  if (err.name === 'ValidationError' && err.errors) {
    statusCode = 400;
    message = 'Document validation failed';
    details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier format for ${err.path}`;
  }

  // Multer upload errors
  if (err.name === 'MulterError') {
    statusCode = 400;
    message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded file exceeds the 5 MB size limit.'
        : `File upload error: ${err.message}`;
  }

  if (statusCode >= 500) {
    logger.error('Unhandled API Error', {
      path: req.originalUrl,
      method: req.method,
      statusCode,
      message: err.message,
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    });
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(details ? { details } : {}),
  });
}

module.exports = {
  AppError,
  asyncHandler,
  notFoundHandler,
  errorHandler,
};
