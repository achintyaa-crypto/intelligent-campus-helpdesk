import rateLimit from 'express-rate-limit';

/**
 * Authentication Rate Limiter
 * Restricts brute-force attempts on login and registration endpoints.
 * 15-minute window with maximum 15 requests per IP.
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15, // Limit each IP to 15 requests per windowMs
  standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
  legacyHeaders: false, // Disable `X-RateLimit-*` headers
  message: {
    success: false,
    message: 'Too many authentication attempts from this IP address. Please try again after 15 minutes.',
  },
});

/**
 * General API Rate Limiter
 * Protects server from denial-of-service and excessive scraping.
 * 1-minute window with maximum 120 requests per IP.
 */
export const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 120, // Limit each IP to 120 requests per minute
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many API requests from this IP address. Please slow down.',
  },
});

export default {
  authLimiter,
  apiLimiter,
};
