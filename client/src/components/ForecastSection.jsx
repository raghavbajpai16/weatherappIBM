import { CloudRain } from 'lucide-react';
import WeatherIcon from './WeatherIcon';

function formatShortDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(`${dateStr}T12:00:00Z`);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export default function ForecastSection({ forecast = [], units = 'metric' }) {
  if (!forecast || forecast.length === 0) return null;

  const tempSymbol = units === 'imperial' ? '°F' : '°C';

  return (
    <section className="card forecast-section" aria-label="Five-Day Forecast">
      <div className="section-header">
        <h2 className="section-title">5-Day Forecast</h2>
        <span className="section-subtitle">Daily outlook & precipitation chance</span>
      </div>

      <div className="forecast-grid">
        {forecast.map((day) => (
          <article key={day.date} className="forecast-card">
            <div className="forecast-card__top">
              <span className="forecast-day">{day.dayName}</span>
              <span className="forecast-date">{formatShortDate(day.date)}</span>
            </div>

            <div className="forecast-card__icon">
              <WeatherIcon icon={day.icon} condition={day.condition} size={34} />
            </div>

            <div className="forecast-card__condition" title={day.description}>
              {day.condition}
            </div>

            <div className="forecast-card__temps">
              <span className="temp-max">
                {day.tempMax}
                {tempSymbol}
              </span>
              <span className="temp-sep">/</span>
              <span className="temp-min">
                {day.tempMin}
                {tempSymbol}
              </span>
            </div>

            <div className="forecast-card__pop" title="Probability of precipitation">
              <CloudRain size={13} />
              <span>{day.pop ?? 0}%</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
