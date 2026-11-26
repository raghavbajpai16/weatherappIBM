/**
 * Deterministic local OpenWeatherMap-compatible demo weather provider.
 * Used automatically when OPENWEATHER_API_KEY is not configured or WEATHER_PROVIDER_MODE=demo.
 */

const DEMO_CITIES = [
  {
    city: 'Kanpur',
    country: 'IN',
    lat: 26.4499,
    lon: 80.3319,
    timezoneOffset: 19800,
    baseTempC: 27,
    feelsLikeOffsetC: 1,
    condition: 'Clear',
    description: 'clear sky',
    icon: '01d',
    humidity: 44,
    windSpeedMs: 3.4,
    pressure: 1015,
    visibility: 10000,
    forecastPattern: [
      { offsetC: 0, minDelta: -6, maxDelta: 3, condition: 'Clear', description: 'clear sky', icon: '01d', pop: 0.05 },
      { offsetC: 1, minDelta: -5, maxDelta: 4, condition: 'Clear', description: 'sunny afternoon', icon: '01d', pop: 0.05 },
      { offsetC: -1, minDelta: -6, maxDelta: 2, condition: 'Clouds', description: 'scattered clouds', icon: '03d', pop: 0.15 },
      { offsetC: -2, minDelta: -7, maxDelta: 2, condition: 'Mist', description: 'morning haze', icon: '50d', pop: 0.1 },
      { offsetC: 0, minDelta: -5, maxDelta: 3, condition: 'Clear', description: 'clear sky', icon: '01d', pop: 0.05 },
    ],
  },
  {
    city: 'Lucknow',
    country: 'IN',
    lat: 26.8467,
    lon: 80.9462,
    timezoneOffset: 19800,
    baseTempC: 26,
    feelsLikeOffsetC: 1,
    condition: 'Mist',
    description: 'light mist',
    icon: '50d',
    humidity: 58,
    windSpeedMs: 2.8,
    pressure: 1014,
    visibility: 6500,
    forecastPattern: [
      { offsetC: 0, minDelta: -6, maxDelta: 3, condition: 'Mist', description: 'light mist', icon: '50d', pop: 0.1 },
      { offsetC: 1, minDelta: -5, maxDelta: 3, condition: 'Clear', description: 'clear sky', icon: '01d', pop: 0.05 },
      { offsetC: 0, minDelta: -6, maxDelta: 2, condition: 'Clouds', description: 'few clouds', icon: '02d', pop: 0.2 },
      { offsetC: -1, minDelta: -5, maxDelta: 2, condition: 'Clouds', description: 'broken clouds', icon: '04d', pop: 0.25 },
      { offsetC: 1, minDelta: -5, maxDelta: 4, condition: 'Clear', description: 'clear sky', icon: '01d', pop: 0.05 },
    ],
  },
  {
    city: 'Delhi',
    country: 'IN',
    lat: 28.6139,
    lon: 77.209,
    timezoneOffset: 19800,
    baseTempC: 25,
    feelsLikeOffsetC: 0,
    condition: 'Clouds',
    description: 'scattered clouds',
    icon: '03d',
    humidity: 51,
    windSpeedMs: 4.1,
    pressure: 1013,
    visibility: 8000,
    forecastPattern: [
      { offsetC: 0, minDelta: -5, maxDelta: 3, condition: 'Clouds', description: 'scattered clouds', icon: '03d', pop: 0.15 },
      { offsetC: -1, minDelta: -6, maxDelta: 2, condition: 'Mist', description: 'haze', icon: '50d', pop: 0.1 },
      { offsetC: 1, minDelta: -5, maxDelta: 4, condition: 'Clear', description: 'clear sky', icon: '01d', pop: 0.05 },
      { offsetC: 0, minDelta: -6, maxDelta: 3, condition: 'Clouds', description: 'few clouds', icon: '02d', pop: 0.2 },
      { offsetC: -2, minDelta: -6, maxDelta: 1, condition: 'Rain', description: 'light rain', icon: '10d', pop: 0.55 },
    ],
  },
  {
    city: 'Mumbai',
    country: 'IN',
    lat: 19.076,
    lon: 72.8777,
    timezoneOffset: 19800,
    baseTempC: 29,
    feelsLikeOffsetC: 4,
    condition: 'Rain',
    description: 'moderate rain',
    icon: '10d',
    humidity: 82,
    windSpeedMs: 6.2,
    pressure: 1008,
    visibility: 5500,
    forecastPattern: [
      { offsetC: 0, minDelta: -4, maxDelta: 2, condition: 'Rain', description: 'moderate rain', icon: '10d', pop: 0.8 },
      { offsetC: -1, minDelta: -4, maxDelta: 2, condition: 'Rain', description: 'light rain', icon: '10d', pop: 0.65 },
      { offsetC: 0, minDelta: -3, maxDelta: 3, condition: 'Clouds', description: 'overcast clouds', icon: '04d', pop: 0.4 },
      { offsetC: 1, minDelta: -4, maxDelta: 3, condition: 'Clouds', description: 'scattered clouds', icon: '03d', pop: 0.25 },
      { offsetC: 1, minDelta: -3, maxDelta: 3, condition: 'Clear', description: 'warm & sunny', icon: '01d', pop: 0.15 },
    ],
  },
  {
    city: 'Dehradun',
    country: 'IN',
    lat: 30.3165,
    lon: 78.0322,
    timezoneOffset: 19800,
    baseTempC: 20,
    feelsLikeOffsetC: -1,
    condition: 'Clouds',
    description: 'broken clouds',
    icon: '04d',
    humidity: 66,
    windSpeedMs: 2.3,
    pressure: 1018,
    visibility: 9000,
    forecastPattern: [
      { offsetC: 0, minDelta: -7, maxDelta: 3, condition: 'Clouds', description: 'broken clouds', icon: '04d', pop: 0.25 },
      { offsetC: -2, minDelta: -7, maxDelta: 2, condition: 'Rain', description: 'light mountain rain', icon: '10d', pop: 0.6 },
      { offsetC: -1, minDelta: -6, maxDelta: 3, condition: 'Mist', description: 'valley mist', icon: '50d', pop: 0.2 },
      { offsetC: 1, minDelta: -6, maxDelta: 4, condition: 'Clear', description: 'crisp clear sky', icon: '01d', pop: 0.05 },
      { offsetC: 2, minDelta: -5, maxDelta: 4, condition: 'Clear', description: 'sunny', icon: '01d', pop: 0.05 },
    ],
  },
];

function convertTemp(tempC, units) {
  if (units === 'imperial') {
    return Math.round((tempC * 9) / 5 + 32);
  }
  return Math.round(tempC);
}

function convertWind(windMs, units) {
  if (units === 'imperial') {
    return Number((windMs * 2.23694).toFixed(1));
  }
  return Number(windMs.toFixed(1));
}

function findDemoCity({ city, lat, lon }) {
  if (city) {
    const normalized = city.trim().toLowerCase();
    return DEMO_CITIES.find((c) => c.city.toLowerCase() === normalized) || null;
  }

  if (lat !== undefined && lon !== undefined) {
    // Pick nearest demo city by Euclidean distance
    let nearest = DEMO_CITIES[0];
    let minDist = Infinity;
    for (const c of DEMO_CITIES) {
      const dist = Math.hypot(c.lat - lat, c.lon - lon);
      if (dist < minDist) {
        minDist = dist;
        nearest = c;
      }
    }
    return nearest;
  }

  return null;
}

export function getDemoWeatherData({ city, lat, lon, units = 'metric' }) {
  const match = findDemoCity({ city, lat, lon });
  if (!match) {
    return null;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  // Deterministic sunrise/sunset for today UTC adjusted by city timezone
  const dayStart = Math.floor(nowSec / 86400) * 86400;
  const sunrise = dayStart + 6 * 3600 - match.timezoneOffset + 19800;
  const sunset = dayStart + 17 * 3600 + 30 * 60 - match.timezoneOffset + 19800;

  const forecast = match.forecastPattern.map((day, idx) => {
    const dayTs = dayStart + (idx + 1) * 86400 + 12 * 3600;
    const dateObj = new Date(dayTs * 1000);
    const dateStr = dateObj.toISOString().slice(0, 10);
    const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });

    const tempDayC = match.baseTempC + day.offsetC;
    const tempMinC = tempDayC + day.minDelta;
    const tempMaxC = tempDayC + day.maxDelta;

    return {
      date: dateStr,
      dayName,
      tempMin: convertTemp(tempMinC, units),
      tempMax: convertTemp(tempMaxC, units),
      condition: day.condition,
      description: day.description,
      icon: day.icon,
      pop: Math.round(day.pop * 100),
    };
  });

  return {
    location: {
      city: match.city,
      country: match.country,
      lat: match.lat,
      lon: match.lon,
      timezoneOffset: match.timezoneOffset,
    },
    current: {
      temp: convertTemp(match.baseTempC, units),
      feelsLike: convertTemp(match.baseTempC + match.feelsLikeOffsetC, units),
      tempMin: convertTemp(match.baseTempC + match.forecastPattern[0].minDelta, units),
      tempMax: convertTemp(match.baseTempC + match.forecastPattern[0].maxDelta, units),
      condition: match.condition,
      description: match.description,
      icon: match.icon,
      humidity: match.humidity,
      windSpeed: convertWind(match.windSpeedMs, units),
      pressure: match.pressure,
      visibility: match.visibility,
      sunrise,
      sunset,
      dt: nowSec,
    },
    forecast,
    units,
    source: 'demo',
    isDemo: true,
    demoCitiesAvailable: DEMO_CITIES.map((c) => c.city),
  };
}

export function getDemoCityList() {
  return DEMO_CITIES.map((c) => ({
    city: c.city,
    country: c.country,
    condition: c.condition,
  }));
}
