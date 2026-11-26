import express from 'express';
import SearchHistory from '../models/SearchHistory.js';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

// GET /api/history
router.get(
  '/',
  protect,
  asyncHandler(async (req, res) => {
    const history = await SearchHistory.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(10);

    res.status(200).json({
      success: true,
      history,
    });
  })
);

// DELETE /api/history
router.delete(
  '/',
  protect,
  asyncHandler(async (req, res) => {
    await SearchHistory.deleteMany({ user: req.user._id });
    res.status(200).json({
      success: true,
      message: 'Search history cleared.',
    });
  })
);

export default router;
