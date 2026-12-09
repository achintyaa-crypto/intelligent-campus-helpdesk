import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import User from '../models/User.js';
import { AppError } from '../utils/appError.js';

/**
 * Authentication & RBAC Middleware
 */

/**
 * Protect routes: verify JWT Bearer token on authorization header
 */
export const protect = async (req, res, next) => {
  try {
    let token;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer')
    ) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return next(
        new AppError('Authentication required. Please provide a valid Bearer token.', 401)
      );
    }

    try {
      const decoded = jwt.verify(token, env.JWT_SECRET);
      const user = await User.findById(decoded.id);

      if (!user) {
        return next(new AppError('User belonging to this token no longer exists.', 401));
      }

      if (!user.isActive) {
        return next(new AppError('User account has been deactivated. Please contact support.', 403));
      }

      req.user = user;
      next();
    } catch (jwtErr) {
      return next(new AppError('Invalid or expired authentication token.', 401));
    }
  } catch (error) {
    next(error);
  }
};

/**
 * Restrict routes to specific user roles (RBAC: 'customer', 'agent', 'admin')
 * @param  {...string} roles 
 */
export const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access denied. Requires one of [${roles.join(', ')}] permissions. Current role: ${req.user?.role || 'Guest'}`,
          403
        )
      );
    }
    next();
  };
};

export default {
  protect,
  restrictTo,
};
