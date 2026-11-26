import { History, Trash2 } from 'lucide-react';
import WeatherIcon from './WeatherIcon';

export default function HistoryPanel({
  history = [],
  loading,
  clearing,
  onSelectCity,
  onClearHistory,
}) {
  return (
    <section className="card side-panel" aria-label="Recent Searches">
      <div className="section-header">
        <div className="section-title-row">
          <History size={18} className="text-accent" />
          <h2 className="section-title">Recent Searches</h2>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            className="btn btn--ghost btn--xs"
            onClick={onClearHistory}
            disabled={clearing}
          >
            <Trash2 size={13} />
            <span>{clearing ? 'Clearing...' : 'Clear History'}</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="skeleton-list">
          <div className="skeleton-row" />
          <div className="skeleton-row" />
          <div className="skeleton-row" />
        </div>
      ) : history.length === 0 ? (
        <div className="empty-state empty-state--compact">
          <p className="empty-state__title">No recent searches</p>
          <p className="empty-state__desc">
            Your last 10 weather lookups will appear here automatically.
          </p>
        </div>
      ) : (
        <ul className="panel-list">
          {history.map((item) => {
            const symbol = item.units === 'imperial' ? '°F' : '°C';
            return (
              <li key={item._id} className="panel-item">
                <button
                  type="button"
                  className="panel-item__main panel-item__main--history"
                  onClick={() => onSelectCity(item.city)}
                >
                  <div className="history-left">
                    <WeatherIcon icon={item.icon} condition={item.condition} size={18} />
                    <div>
                      <span className="panel-item__city">
                        {item.city}, <span className="panel-item__country">{item.country}</span>
                      </span>
                      <span className="history-condition">{item.condition}</span>
                    </div>
                  </div>
                  <span className="history-temp">
                    {item.temp}
                    {symbol}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
