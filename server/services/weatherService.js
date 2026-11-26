import axios from 'axios';
import WeatherCache from '../models/WeatherCache.js';
import SearchHistory from '../models/SearchHistory.js';
import { AppError } from '../middleware/errorHandler.js';
import { getDemoWeatherData } from './demoWeatherProvider.js';
import { fetchFromOpenMeteo } from './openMeteoProvider.js';

const OWM_BASE_URL = 'https://api.openweathermap.org/data/2.5';
const CACHE_TTL_SECONDS = 600;
const OWM_TIMEOUT_MS = 8000;

export function getProviderMode() {
  const explicit = (process.env.WEATHER_PROVIDER_MODE || 'auto').toLowerCase();
  const hasKey = Boolean(process.env.OPENWEATHER_API_KEY && process.env.OPENWEATHER_API_KEY.trim());
  if (explicit === 'demo') return 'demo';
  if (explicit === 'openmeteo') return 'openmeteo';
  if (explicit === 'live') return 'live';
  return hasKey ? 'live' : 'demo';
}

export function buildCacheKey({ city, lat, lon, units, mode }) {
  if (city) {
    return `${mode}:city:${city.trim().toLowerCase()}:${units}`;
  }
  const roundedLat = Number(lat).toFixed(2);
  const roundedLon = Number(lon).toFixed(2);
  return `${mode}:coord:${roundedLat},${roundedLon}:${units}`;
}

/**
 * Converts OpenWeatherMap 3-hour forecast entries into 5 daily summary cards.
 */
export function normalizeOwmForecast(forecastList = [], timezoneOffset = 0) {
  const byDate = new Map();

  for (const entry of forecastList) {
    const localMs = (entry.dt + timezoneOffset) * 1000;
    const localDate = new Date(localMs);
    const dateKey = localDate.toISOString().slice(0, 10);

    if (!byDate.has(dateKey)) {
      byDate.set(dateKey, []);
    }
    byDate.get(dateKey).push(entry);
  }

  const todayKey = new Date((Math.floor(Date.now() / 1000) + timezoneOffset) * 1000)
    .toISOString()
    .slice(0, 10);

  const days = [];
  for (const [dateKey, entries] of byDate.entries()) {
    if (dateKey === todayKey && byDate.size > 5) continue;

    let minTemp = Infinity;
    let maxTemp = -Infinity;
    let maxPop = 0;

    for (const item of entries) {
      if (item.main?.temp_min < minTemp) minTemp = item.main.temp_min;
      if (item.main?.temp_max > maxTemp) maxTemp = item.main.temp_max;
      if (typeof item.pop === 'number' && item.pop > maxPop) maxPop = item.pop;
    }

    // Pick representative midday entry
    const middayEntry = entries[Math.floor(entries.length / 2)] || entries[0];
    const weatherInfo = middayEntry.weather?.[0] || {};
    const dateObj = new Date(`${dateKey}T12:00:00Z`);

    days.push({
      date: dateKey,
      dayName: dateObj.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
      tempMin: Math.round(minTemp),
      tempMax: Math.round(maxTemp),
      condition: weatherInfo.main || 'Clear',
      description: weatherInfo.description || 'clear sky',
      icon: weatherInfo.icon || '01d',
      pop: Math.round(maxPop * 100),
    });

    if (days.length === 5) break;
  }

  return days;
}

export function normalizeOwmPayload(currentData, forecastData, units) {
  const weatherInfo = currentData.weather?.[0] || {};
  const timezoneOffset = currentData.timezone ?? forecastData.city?.timezone ?? 0;

  return {
    location: {
      city: currentData.name || forecastData.city?.name || 'Unknown',
      country: currentData.sys?.country || forecastData.city?.country || '',
      lat: currentData.coord?.lat ?? forecastData.city?.coord?.lat ?? 0,
      lon: currentData.coord?.lon ?? forecastData.city?.coord?.lon ?? 0,
      timezoneOffset,
    },
    current: {
      temp: Math.round(currentData.main?.temp ?? 0),
      feelsLike: Math.round(currentData.main?.feels_like ?? currentData.main?.temp ?? 0),
      tempMin: Math.round(currentData.main?.temp_min ?? 0),
      tempMax: Math.round(currentData.main?.temp_max ?? 0),
      condition: weatherInfo.main || 'Clear',
      description: weatherInfo.description || 'clear sky',
      icon: weatherInfo.icon || '01d',
      humidity: currentData.main?.humidity ?? 0,
      windSpeed: Number((currentData.wind?.speed ?? 0).toFixed(1)),
      pressure: currentData.main?.pressure ?? 0,
      visibility: currentData.visibility ?? 10000,
      sunrise: currentData.sys?.sunrise ?? 0,
      sunset: currentData.sys?.sunset ?? 0,
      dt: currentData.dt ?? Math.floor(Date.now() / 1000),
    },
    forecast: normalizeOwmForecast(forecastData.list || [], timezoneOffset),
    units,
    source: 'openweathermap',
    isDemo: false,
  };
}

async function fetchFromOpenWeather({ city, lat, lon, units }) {
  const apiKey = process.env.OPENWEATHER_API_KEY?.trim();
  if (!apiKey) {
    throw new AppError('Weather API key is not configured.', 502, 'WEATHER_API_UNCONFIGURED');
  }

  const baseUrl = process.env.OWM_BASE_URL || OWM_BASE_URL;
  const params = {
    appid: apiKey,
    units,
  };

  if (city) {
    params.q = city.trim();
  } else {
    params.lat = lat;
    params.lon = lon;
  }

  try {
    const [currentRes, forecastRes] = await Promise.all([
      axios.get(`${baseUrl}/weather`, { params, timeout: OWM_TIMEOUT_MS }),
      axios.get(`${baseUrl}/forecast`, { params, timeout: OWM_TIMEOUT_MS }),
    ]);

    return normalizeOwmPayload(currentRes.data, forecastRes.data, units);
  } catch (err) {
    const status = err.response?.status;
    if (status === 404) {
      throw new AppError('City not found.', 404, 'CITY_NOT_FOUND');
    }
    if (status === 401) {
      throw new AppError('Weather service credentials are invalid.', 502, 'WEATHER_AUTH_FAILED');
    }
    throw new AppError('Weather service is unavailable right now.', 502, 'WEATHER_SERVICE_UNAVAILABLE');
  }
}

async function recordSearchHistory(userId, queryLabel, weatherPayload) {
  await SearchHistory.create({
    user: userId,
    query: queryLabel,
    city: weatherPayload.location.city,
    country: weatherPayload.location.country || 'N/A',
    temp: weatherPayload.current.temp,
    units: weatherPayload.units,
    condition: weatherPayload.current.condition,
    icon: weatherPayload.current.icon,
    lat: weatherPayload.location.lat,
    lon: weatherPayload.location.lon,
  });

  // Retain at most 10 most recent entries per user
  const extraEntries = await SearchHistory.find({ user: userId })
    .sort({ createdAt: -1 })
    .skip(10)
    .select('_id');

  if (extraEntries.length > 0) {
    const idsToDelete = extraEntries.map((doc) => doc._id);
    await SearchHistory.deleteMany({ _id: { $in: idsToDelete } });
  }
}

export async function getWeatherForUser({ userId, city, lat, lon, units = 'metric' }) {
  const mode = getProviderMode();
  const cacheKey = buildCacheKey({ city, lat, lon, units, mode });
  const queryLabel = city ? city.trim() : `${Number(lat).toFixed(2)}, ${Number(lon).toFixed(2)}`;

  // 1. Check MongoDB cache first
  const cachedDoc = await WeatherCache.findOne({ key: cacheKey });
  if (cachedDoc) {
    const ageSeconds = Math.floor((Date.now() - new Date(cachedDoc.createdAt).getTime()) / 1000);
    if (ageSeconds < CACHE_TTL_SECONDS) {
      await recordSearchHistory(userId, queryLabel, cachedDoc.data);
      return {
        ...cachedDoc.data,
        cache: {
          cached: true,
          fetchedAt: cachedDoc.createdAt,
          expiresInSeconds: Math.max(0, CACHE_TTL_SECONDS - ageSeconds),
        },
      };
    }
    // Defensive cleanup if TTL background monitor hasn't purged an expired document yet
    await WeatherCache.deleteOne({ _id: cachedDoc._id });
  }

  // 2. Fetch fresh data from live OpenWeatherMap, Open-Meteo, or deterministic demo provider
  let normalizedData;
  if (mode === 'live') {
    normalizedData = await fetchFromOpenWeather({ city, lat, lon, units });
  } else if (mode === 'openmeteo') {
    normalizedData = await fetchFromOpenMeteo({ city, lat, lon, units });
  } else {
    normalizedData = getDemoWeatherData({ city, lat, lon, units });
    if (!normalizedData) {
      throw new AppError(
        'City not found. In demo mode, try Kanpur, Lucknow, Delhi, Mumbai, or Dehradun.',
        404,
        'CITY_NOT_FOUND'
      );
    }
  }

  // 3. Persist in WeatherCache
  const now = new Date();
  await WeatherCache.findOneAndUpdate(
    { key: cacheKey },
    { key: cacheKey, data: normalizedData, createdAt: now },
    { upsert: true, new: true }
  );

  // 4. Record in user's SearchHistory
  await recordSearchHistory(userId, queryLabel, normalizedData);

  return {
    ...normalizedData,
    cache: {
      cached: false,
      fetchedAt: now,
      expiresInSeconds: CACHE_TTL_SECONDS,
    },
  };
}
