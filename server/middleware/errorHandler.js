export class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
    code: 'ROUTE_NOT_FOUND',
  });
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'An unexpected error occurred.';
  let code = err.code || 'INTERNAL_ERROR';

  // Mongoose duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    const fields = Object.keys(err.keyPattern || {});
    if (fields.includes('email')) {
      message = 'Email already registered.';
      code = 'DUPLICATE_EMAIL';
    } else if (fields.includes('city')) {
      message = 'Favourite city already exists.';
      code = 'DUPLICATE_FAVORITE';
    } else {
      message = 'Resource already exists.';
      code = 'DUPLICATE_RESOURCE';
    }
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    const firstError = Object.values(err.errors || {})[0];
    message = firstError?.message || 'Invalid input data.';
    code = 'VALIDATION_ERROR';
  }

  // Mongoose invalid ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid resource identifier.';
    code = 'INVALID_ID';
  }

  // JWT errors
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Session expired.';
    code = 'TOKEN_EXPIRED';
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token.';
    code = 'INVALID_TOKEN';
  }

  // Never leak stack traces or internal DB details in responses
  if (statusCode >= 500 && !err.isOperational) {
    if (process.env.NODE_ENV !== 'test') {
      console.error('[Server Error]', err);
    }
    message = 'Internal server error. Please try again later.';
  }

  res.status(statusCode).json({
    success: false,
    message,
    code,
  });
}
