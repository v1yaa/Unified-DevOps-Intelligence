'use strict';

const { logger } = require('./logger');

/**
 * Centralized Express error handler.
 * Must be registered after all routes.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || err.status || 500;
  const isOperational = err.isOperational || false;

  // Always log the error
  logger.error(`[${req.id}] ${err.message}`, {
    stack: err.stack,
    method: req.method,
    url: req.originalUrl,
    statusCode,
  });

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: messages,
      requestId: req.id,
      timestamp: new Date().toISOString(),
    });
  }

  // Mongoose cast error (bad ObjectId)
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid value for field: ${err.path}`,
      requestId: req.id,
      timestamp: new Date().toISOString(),
    });
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(409).json({
      success: false,
      message: `Duplicate value for ${field}`,
      requestId: req.id,
      timestamp: new Date().toISOString(),
    });
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid token',
      requestId: req.id,
      timestamp: new Date().toISOString(),
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Token expired',
      requestId: req.id,
      timestamp: new Date().toISOString(),
    });
  }

  // Operational (expected) errors — safe to expose message
  if (isOperational) {
    return res.status(statusCode).json({
      success: false,
      message: err.message,
      requestId: req.id,
      timestamp: new Date().toISOString(),
    });
  }

  // Unknown errors — don't leak internals in production
  const message = process.env.NODE_ENV === 'production'
    ? 'An unexpected error occurred'
    : err.message;

  return res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
    requestId: req.id,
    timestamp: new Date().toISOString(),
  });
};

/**
 * Helper: create an operational AppError.
 */
class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = errorHandler;
module.exports.AppError = AppError;
