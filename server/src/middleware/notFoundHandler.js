import { AppError } from '../utils/appError.js';

/**
 * 404 Not Found Route Middleware
 */
export const notFoundHandler = (req, res, next) => {
  const error = new AppError(`Resource not found: ${req.method} ${req.originalUrl}`, 404);
  next(error);
};

export default notFoundHandler;
