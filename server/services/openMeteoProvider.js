import axios from 'axios';
import { AppError } from '../middleware/errorHandler.js';

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const TIMEOUT_MS = 8000;

function mapWmoCode(code) {
  if (code === 0) return { condition: 'Clear', description: 'clear sky', icon: '01d' };
  if (code === 1 || code === 2) return { condition: 'Clouds', description: 'partly cloudy', icon: '02d' };
  if (code === 3) return { condition: 'Clouds', description: 'overcast clouds', icon: '04d' };
  if (code === 45 || code === 48) return { condition: 'Mist', description: 'foggy / mist', icon: '50d' };
  if (code >= 51 && code <= 57) return { condition: 'Drizzle', description: 'light drizzle', icon: '09d' };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return { condition: 'Rain', description: 'rain showers', icon: '10d' };
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { condition: 'Snow', description: 'snowfall', icon: '13d' };
  }
  if (code >= 95) return { condition: 'Thunderstorm', description: 'thunderstorm', icon: '11d' };
  return { condition: 'Clear', description: 'clear sky', icon: '01d' };
}

export async function fetchFromOpenMeteo({ city, lat, lon, units = 'metric' }) {
  try {
    let resolvedLat = lat;
    let resolvedLon = lon;
    let resolvedCity = city ? city.trim() : 'Current Location';
    let resolvedCountry = '';

    if (city) {
      const geoRes = await axios.get(GEOCODING_URL, {
        params: { name: city.trim(), count: 5, language: 'en', format: 'json' },
        timeout: TIMEOUT_MS,
      });

      const results = geoRes.data?.results || [];
      if (results.length === 0) {
        throw new AppError('City not found.', 404, 'CITY_NOT_FOUND');
      }

      // Prefer the most populated city when multiple places share the same name
      const match = [...results].sort((a, b) => (b.population || 0) - (a.population || 0))[0];

      resolvedLat = match.latitude;
      resolvedLon = match.longitude;
      resolvedCity = match.name;
      resolvedCountry = match.country_code || '';
    }

    const weatherRes = await axios.get(FORECAST_URL, {
      params: {
        latitude: resolvedLat,
        longitude: resolvedLon,
        current:
          'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,surface_pressure,wind_speed_10m,visibility',
        daily:
          'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max',
        temperature_unit: units === 'imperial' ? 'fahrenheit' : 'celsius',
        wind_speed_unit: units === 'imperial' ? 'mph' : 'ms',
        timezone: 'auto',
        timeformat: 'unixtime',
        forecast_days: 6,
      },
      timeout: TIMEOUT_MS,
    });

    const data = weatherRes.data;
    const current = data.current || {};
    const daily = data.daily || {};
    const timezoneOffset = data.utc_offset_seconds ?? 0;
    const currentMeta = mapWmoCode(current.weather_code ?? 0);

    // Build 5-day forecast (skipping index 0 which is today)
    const forecast = [];
    const timeArr = daily.time || [];
    for (let i = 1; i < timeArr.length && forecast.length < 5; i += 1) {
      const dayTs = timeArr[i];
      const dateObj = new Date((dayTs + timezoneOffset) * 1000);
      const dateStr = dateObj.toISOString().slice(0, 10);
      const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
      const dayMeta = mapWmoCode(daily.weather_code?.[i] ?? 0);

      forecast.push({
        date: dateStr,
        dayName,
        tempMin: Math.round(daily.temperature_2m_min?.[i] ?? 0),
        tempMax: Math.round(daily.temperature_2m_max?.[i] ?? 0),
        condition: dayMeta.condition,
        description: dayMeta.description,
        icon: dayMeta.icon,
        pop: Math.round(daily.precipitation_probability_max?.[i] ?? 0),
      });
    }

    return {
      location: {
        city: resolvedCity,
        country: resolvedCountry || 'GL',
        lat: resolvedLat,
        lon: resolvedLon,
        timezoneOffset,
      },
      current: {
        temp: Math.round(current.temperature_2m ?? 0),
        feelsLike: Math.round(current.apparent_temperature ?? current.temperature_2m ?? 0),
        tempMin: Math.round(daily.temperature_2m_min?.[0] ?? current.temperature_2m ?? 0),
        tempMax: Math.round(daily.temperature_2m_max?.[0] ?? current.temperature_2m ?? 0),
        condition: currentMeta.condition,
        description: currentMeta.description,
        icon: currentMeta.icon,
        humidity: Math.round(current.relative_humidity_2m ?? 0),
        windSpeed: Number((current.wind_speed_10m ?? 0).toFixed(1)),
        pressure: Math.round(current.surface_pressure ?? 1013),
        visibility: Math.round(current.visibility ?? 10000),
        sunrise: daily.sunrise?.[0] ?? 0,
        sunset: daily.sunset?.[0] ?? 0,
        dt: current.time ?? Math.floor(Date.now() / 1000),
      },
      forecast,
      units,
      source: 'open-meteo',
      isDemo: false,
    };
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError('Weather service is unavailable right now.', 502, 'WEATHER_SERVICE_UNAVAILABLE');
  }
}
