import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { AppError, asyncHandler } from './errorHandler.js';

export function getJwtSecret() {
  return process.env.JWT_SECRET || 'skycast_dev_fallback_secret_change_in_prod';
}

export function signToken(userId) {
  return jwt.sign({ id: userId }, getJwtSecret(), {
    expiresIn: '7d',
  });
}

export const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required.', 401, 'AUTH_REQUIRED');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError('Authentication required.', 401, 'AUTH_REQUIRED');
  }

  const decoded = jwt.verify(token, getJwtSecret());
  const user = await User.findById(decoded.id);
  if (!user) {
    throw new AppError('User account no longer exists.', 401, 'USER_NOT_FOUND');
  }

  req.user = user;
  next();
});
