import env from '../config/env.js';
import { sendError } from '../utils/apiResponse.js';
import logger from '../utils/logger.js';

/**
 * Global Error Handler Middleware
 */
export const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message || 'Internal Server Error';
  error.statusCode = err.statusCode || 500;

  // Log error stack for debugging
  logger.error(`Error processing ${req.method} ${req.originalUrl}: ${error.message}`);
  if (env.isDevelopment) {
    console.error(err);
  }

  // Handle Mongoose Bad ObjectId (CastError)
  if (err.name === 'CastError') {
    const message = `Resource not found with id of ${err.value}`;
    return sendError(res, 404, message);
  }

  // Handle Mongoose Duplicate Key Error (Code 11000)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'Field';
    const message = `Duplicate value entered for '${field}'. Please use another value.`;
    return sendError(res, 400, message);
  }

  // Handle Mongoose Validation Error
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors || {}).map((val) => val.message);
    const message = 'Validation Failed';
    return sendError(res, 400, message, errors);
  }

  // Handle JWT Malformed / Expired Errors
  if (err.name === 'JsonWebTokenError') {
    return sendError(res, 401, 'Invalid authentication token');
  }

  if (err.name === 'TokenExpiredError') {
    return sendError(res, 401, 'Authentication token has expired. Please log in again.');
  }

  // Final fallback for operational vs unknown errors
  return sendError(
    res,
    error.statusCode,
    error.message,
    env.isDevelopment ? { stack: err.stack } : null
  );
};

export default errorHandler;
