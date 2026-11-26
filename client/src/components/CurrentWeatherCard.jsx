import {
  Bookmark,
  BookmarkCheck,
  Droplets,
  Wind,
  Gauge,
  Eye,
  Sunrise,
  Sunset,
  Thermometer,
  Database,
} from 'lucide-react';
import WeatherIcon from './WeatherIcon';

function formatUnixTime(unixSec, timezoneOffset = 0) {
  if (!unixSec) return '--:--';
  const date = new Date((unixSec + timezoneOffset) * 1000);
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  });
}

function formatLocalDateTime(unixSec, timezoneOffset = 0) {
  if (!unixSec) return '';
  const date = new Date((unixSec + timezoneOffset) * 1000);
  return date.toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  });
}

export default function CurrentWeatherCard({
  weather,
  isSaved,
  savingFavorite,
  onToggleFavorite,
}) {
  if (!weather) return null;

  const { location, current, units, isDemo, cache } = weather;
  const tempSymbol = units === 'imperial' ? '°F' : '°C';
  const windUnit = units === 'imperial' ? 'mph' : 'm/s';
  const visibilityKm = ((current.visibility ?? 10000) / 1000).toFixed(1);

  return (
    <section className="card current-weather-card" aria-label="Current Weather">
      <div className="current-weather__header">
        <div>
          <div className="location-row">
            <h1 className="location-title">
              {location.city}, <span>{location.country}</span>
            </h1>
            <div className="badge-group">
              {isDemo ? (
                <span className="badge badge--demo" title="Deterministic sample data (no live API key configured)">
                  DEMO DATA
                </span>
              ) : (
                <span className="badge badge--live" title="Live OpenWeatherMap data">
                  LIVE DATA
                </span>
              )}
              {cache && (
                <span
                  className={`badge ${cache.cached ? 'badge--cached' : 'badge--fresh'}`}
                  title={
                    cache.cached
                      ? `Served from MongoDB WeatherCache (${cache.expiresInSeconds}s TTL remaining)`
                      : 'Freshly fetched and stored in MongoDB WeatherCache (600s TTL)'
                  }
                >
                  <Database size={12} />
                  {cache.cached ? 'Cached' : 'Fresh'}
                </span>
              )}
            </div>
          </div>
          <p className="location-time">
            Local time: {formatLocalDateTime(current.dt, location.timezoneOffset)}
          </p>
        </div>

        <button
          type="button"
          className={`btn ${isSaved ? 'btn--saved' : 'btn--secondary'}`}
          onClick={onToggleFavorite}
          disabled={savingFavorite}
          aria-pressed={isSaved}
        >
          {isSaved ? <BookmarkCheck size={17} /> : <Bookmark size={17} />}
          <span>{savingFavorite ? 'Saving...' : isSaved ? 'Saved' : 'Save City'}</span>
        </button>
      </div>

      <div className="current-weather__hero">
        <div className="hero-temp-block">
          <WeatherIcon icon={current.icon} condition={current.condition} size={64} />
          <div className="hero-temp-text">
            <span className="hero-temp-value">
              {current.temp}
              {tempSymbol}
            </span>
            <span className="hero-condition">{current.condition}</span>
            <span className="hero-description">{current.description}</span>
          </div>
        </div>

        <div className="hero-range">
          <div className="range-pill">
            <Thermometer size={15} />
            <span>
              Feels like <strong>{current.feelsLike}{tempSymbol}</strong>
            </span>
          </div>
          <div className="range-minmax">
            <span>H: {current.tempMax}{tempSymbol}</span>
            <span>L: {current.tempMin}{tempSymbol}</span>
          </div>
        </div>
      </div>

      <div className="metrics-grid">
        <div className="metric-item">
          <div className="metric-item__label">
            <Droplets size={16} />
            <span>Humidity</span>
          </div>
          <div className="metric-item__value">{current.humidity}%</div>
        </div>

        <div className="metric-item">
          <div className="metric-item__label">
            <Wind size={16} />
            <span>Wind Speed</span>
          </div>
          <div className="metric-item__value">
            {current.windSpeed} {windUnit}
          </div>
        </div>

        <div className="metric-item">
          <div className="metric-item__label">
            <Gauge size={16} />
            <span>Pressure</span>
          </div>
          <div className="metric-item__value">{current.pressure} hPa</div>
        </div>

        <div className="metric-item">
          <div className="metric-item__label">
            <Eye size={16} />
            <span>Visibility</span>
          </div>
          <div className="metric-item__value">{visibilityKm} km</div>
        </div>

        <div className="metric-item">
          <div className="metric-item__label">
            <Sunrise size={16} />
            <span>Sunrise</span>
          </div>
          <div className="metric-item__value">
            {formatUnixTime(current.sunrise, location.timezoneOffset)}
          </div>
        </div>

        <div className="metric-item">
          <div className="metric-item__label">
            <Sunset size={16} />
            <span>Sunset</span>
          </div>
          <div className="metric-item__value">
            {formatUnixTime(current.sunset, location.timezoneOffset)}
          </div>
        </div>
      </div>
    </section>
  );
}
