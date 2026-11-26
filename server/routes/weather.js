import express from 'express';
import { protect } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { getWeatherForUser } from '../services/weatherService.js';
import { getDemoCityList } from '../services/demoWeatherProvider.js';

const router = express.Router();

// GET /api/weather/demo-cities (convenience endpoint for UI suggestions in demo mode)
router.get('/demo-cities', protect, (_req, res) => {
  res.status(200).json({
    success: true,
    cities: getDemoCityList(),
  });
});

// GET /api/weather?city=Kanpur  OR  GET /api/weather?lat=26.4499&lon=80.3319
router.get(
  '/',
  protect,
  asyncHandler(async (req, res) => {
    const { city, lat, lon, units } = req.query;

    const selectedUnits = units !== undefined ? String(units).toLowerCase() : req.user.units || 'metric';
    if (!['metric', 'imperial'].includes(selectedUnits)) {
      throw new AppError('Invalid temperature units. Use "metric" or "imperial".', 400, 'INVALID_UNITS');
    }

    const hasCity = typeof city === 'string' && city.trim().length > 0;
    const hasCoords = lat !== undefined && lon !== undefined && lat !== '' && lon !== '';

    if (!hasCity && !hasCoords) {
      throw new AppError('Please provide a city name or geographic coordinates.', 400, 'MISSING_LOCATION');
    }

    if (hasCity) {
      const trimmed = city.trim();
      if (trimmed.length < 2 || !/[a-zA-Z]/.test(trimmed)) {
        throw new AppError('Please enter a valid city name.', 400, 'INVALID_CITY');
      }

      const weather = await getWeatherForUser({
        userId: req.user._id,
        city: trimmed,
        units: selectedUnits,
      });

      return res.status(200).json({
        success: true,
        weather,
      });
    }

    const parsedLat = Number(lat);
    const parsedLon = Number(lon);
    if (
      Number.isNaN(parsedLat) ||
      Number.isNaN(parsedLon) ||
      parsedLat < -90 ||
      parsedLat > 90 ||
      parsedLon < -180 ||
      parsedLon > 180
    ) {
      throw new AppError('Please provide valid latitude and longitude coordinates.', 400, 'INVALID_COORDINATES');
    }

    const weather = await getWeatherForUser({
      userId: req.user._id,
      lat: parsedLat,
      lon: parsedLon,
      units: selectedUnits,
    });

    return res.status(200).json({
      success: true,
      weather,
    });
  })
);

export default router;
