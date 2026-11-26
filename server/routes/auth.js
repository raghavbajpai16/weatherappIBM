import express from 'express';
import User from '../models/User.js';
import { protect, signToken } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

// POST /api/auth/register
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { name, email, password, units } = req.body || {};

    if (!name || !name.trim() || !email || !email.trim() || !password) {
      throw new AppError('Please provide name, email, and password.', 400, 'MISSING_FIELDS');
    }

    if (typeof password !== 'string' || password.length < 6) {
      throw new AppError('Password must contain at least six characters.', 400, 'SHORT_PASSWORD');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      throw new AppError('Email already registered.', 409, 'DUPLICATE_EMAIL');
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      units: units === 'imperial' ? 'imperial' : 'metric',
    });

    const token = signToken(user._id);

    res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      token,
      user: user.toJSON(),
    });
  })
);

// POST /api/auth/login
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = req.body || {};

    if (!email || !email.trim() || !password) {
      throw new AppError('Please provide both email and password.', 400, 'MISSING_CREDENTIALS');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    const token = signToken(user._id);

    res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      token,
      user: user.toJSON(),
    });
  })
);

// GET /api/auth/me
router.get(
  '/me',
  protect,
  asyncHandler(async (req, res) => {
    res.status(200).json({
      success: true,
      user: req.user.toJSON(),
    });
  })
);

// PATCH /api/auth/units
router.patch(
  '/units',
  protect,
  asyncHandler(async (req, res) => {
    const { units } = req.body || {};
    if (!units || !['metric', 'imperial'].includes(units)) {
      throw new AppError('Temperature units must be either "metric" or "imperial".', 400, 'INVALID_UNITS');
    }

    req.user.units = units;
    await req.user.save();

    res.status(200).json({
      success: true,
      message: 'Temperature preference updated.',
      user: req.user.toJSON(),
    });
  })
);

export default router;
