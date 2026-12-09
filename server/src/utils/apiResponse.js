/**
 * Standardized API Response Utilities
 */

/**
 * Send a standardized success JSON response
 * @param {object} res - Express response object
 * @param {number} statusCode - HTTP status code (200, 201, etc.)
 * @param {string} message - Human-readable summary
 * @param {any} data - Payload data
 * @param {object} meta - Optional metadata (pagination, filters, etc.)
 */
export const sendSuccess = (res, statusCode = 200, message = 'Success', data = null, meta = undefined) => {
  const response = {
    success: true,
    message,
    ...(data !== null && { data }),
    ...(meta !== undefined && { meta }),
  };
  return res.status(statusCode).json(response);
};

/**
 * Send a standardized error JSON response
 * @param {object} res - Express response object
 * @param {number} statusCode - HTTP status code (400, 401, 403, 404, 500, etc.)
 * @param {string} message - Error description
 * @param {any} errors - Optional detailed error breakdown
 */
export const sendError = (res, statusCode = 500, message = 'Internal Server Error', errors = null) => {
  const response = {
    success: false,
    message,
    ...(errors !== null && { errors }),
  };
  return res.status(statusCode).json(response);
};

export default {
  sendSuccess,
  sendError,
};
