/**
 * @file src/middleware/index.js
 * @description Central Middlewares Registry
 */

export { loggerMiddleware, writeErrorLog, default as logger } from './logger.middleware.js';
export { notFoundGuardian, notFoundGuardian as notFoundGuardianMiddleware, default as notFound } from './notFoundGuardian.middleware.js';
export { serverErrorGuardian, serverErrorGuardian as serverErrorGuardianMiddleware, default as serverError } from './serverErrorGuardian.middleware.js';
export {
  authenticate,
  authorizeRoles,
  authenticateToken,
  requireAuth,
  requireRole,
  generateAuthToken,
  verifyAuthToken,
  AUTH_COOKIE_NAME,
  JWT_SECRET,
  default as auth
} from './auth.middleware.js';
