import express from 'express';
import Favorite from '../models/Favorite.js';
import { protect } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

// GET /api/favorites
router.get(
  '/',
  protect,
  asyncHandler(async (req, res) => {
    const favorites = await Favorite.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      favorites,
    });
  })
);

// POST /api/favorites
router.post(
  '/',
  protect,
  asyncHandler(async (req, res) => {
    const { city, country, lat, lon } = req.body || {};

    if (!city || !city.trim() || !country || !country.trim() || lat === undefined || lon === undefined) {
      throw new AppError('City, country, latitude, and longitude are required.', 400, 'MISSING_FAVORITE_FIELDS');
    }

    const normalizedCity = city.trim();
    const normalizedCountry = country.trim().toUpperCase();

    const existing = await Favorite.findOne({
      user: req.user._id,
      city: normalizedCity,
      country: normalizedCountry,
    });

    if (existing) {
      throw new AppError('Favourite city already exists.', 409, 'DUPLICATE_FAVORITE');
    }

    const favorite = await Favorite.create({
      user: req.user._id,
      city: normalizedCity,
      country: normalizedCountry,
      lat: Number(lat),
      lon: Number(lon),
    });

    res.status(201).json({
      success: true,
      message: 'City added to favourites.',
      favorite,
    });
  })
);

// DELETE /api/favorites/:id
router.delete(
  '/:id',
  protect,
  asyncHandler(async (req, res) => {
    const deleted = await Favorite.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!deleted) {
      throw new AppError('Favourite city not found.', 404, 'FAVORITE_NOT_FOUND');
    }

    res.status(200).json({
      success: true,
      message: 'Favourite city removed.',
      id: deleted._id,
    });
  })
);

export default router;
