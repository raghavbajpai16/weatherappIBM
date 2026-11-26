import { useState, useEffect, useCallback } from 'react';
import { Search, LocateFixed, AlertTriangle, CloudSun } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Navbar from '../components/Navbar';
import CurrentWeatherCard from '../components/CurrentWeatherCard';
import ForecastSection from '../components/ForecastSection';
import FavoritesPanel from '../components/FavoritesPanel';
import HistoryPanel from '../components/HistoryPanel';

const SUGGESTED_CITIES = ['Kanpur', 'Lucknow', 'Delhi', 'Mumbai', 'Dehradun'];

export default function DashboardPage() {
  const { user, updateUnits } = useAuth();
  const { showToast } = useToast();

  const [searchInput, setSearchInput] = useState('');
  const [units, setUnits] = useState(user?.units || 'metric');
  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [weatherError, setWeatherError] = useState('');
  const [lastQuery, setLastQuery] = useState({ city: 'Kanpur' });

  const [favorites, setFavorites] = useState([]);
  const [favoritesLoading, setFavoritesLoading] = useState(true);
  const [savingFavorite, setSavingFavorite] = useState(false);

  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [clearingHistory, setClearingHistory] = useState(false);

  const fetchSidePanels = useCallback(async () => {
    try {
      const [favRes, histRes] = await Promise.all([
        api.get('/favorites'),
        api.get('/history'),
      ]);
      setFavorites(favRes.data.favorites || []);
      setHistory(histRes.data.history || []);
    } catch {
      // Non-blocking; individual actions surface errors
    } finally {
      setFavoritesLoading(false);
      setHistoryLoading(false);
    }
  }, []);

  const fetchHistory = useCallback(async () => {
    try {
      const res = await api.get('/history');
      setHistory(res.data.history || []);
    } catch {
      // ignore
    }
  }, []);

  const fetchWeather = useCallback(
    async (query, targetUnits) => {
      setWeatherLoading(true);
      setWeatherError('');
      try {
        const params = { units: targetUnits };
        if (query.city) {
          params.city = query.city;
        } else if (query.lat !== undefined && query.lon !== undefined) {
          params.lat = query.lat;
          params.lon = query.lon;
        }

        const res = await api.get('/weather', { params });
        setWeather(res.data.weather);
        setLastQuery(query);
        fetchHistory();
      } catch (err) {
        const msg = extractErrorMessage(err, 'Unable to fetch weather data.');
        setWeatherError(msg);
        showToast(msg, 'error');
      } finally {
        setWeatherLoading(false);
      }
    },
    [fetchHistory, showToast]
  );

  useEffect(() => {
    const initialUnits = user?.units || 'metric';
    setUnits(initialUnits);
    fetchSidePanels();
    fetchWeather({ city: 'Kanpur' }, initialUnits);
  }, [user?.units, fetchSidePanels, fetchWeather]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    if (!trimmed) {
      showToast('Please enter a valid city name.', 'error');
      return;
    }
    fetchWeather({ city: trimmed }, units);
  };

  const handleSelectCity = (cityName) => {
    setSearchInput(cityName);
    fetchWeather({ city: cityName }, units);
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported by your browser.', 'error');
      return;
    }

    setWeatherLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        fetchWeather({ lat: latitude, lon: longitude }, units);
      },
      () => {
        setWeatherLoading(false);
        showToast('Unable to access your current location.', 'error');
      },
      { timeout: 8000 }
    );
  };

  const handleUnitChange = async (newUnits) => {
    if (newUnits === units) return;
    setUnits(newUnits);
    try {
      await updateUnits(newUnits);
      showToast(
        `Switched to ${newUnits === 'metric' ? 'Celsius (°C)' : 'Fahrenheit (°F)'}.`,
        'info'
      );
      fetchWeather(lastQuery, newUnits);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const currentFavorite = weather
    ? favorites.find(
        (f) =>
          f.city.toLowerCase() === weather.location.city.toLowerCase() &&
          f.country.toLowerCase() === weather.location.country.toLowerCase()
      )
    : null;

  const handleToggleFavorite = async () => {
    if (!weather) return;
    setSavingFavorite(true);
    try {
      if (currentFavorite) {
        await api.delete(`/favorites/${currentFavorite._id}`);
        setFavorites((prev) => prev.filter((f) => f._id !== currentFavorite._id));
        showToast(`${weather.location.city} removed from favourites.`, 'info');
      } else {
        const res = await api.post('/favorites', {
          city: weather.location.city,
          country: weather.location.country,
          lat: weather.location.lat,
          lon: weather.location.lon,
        });
        setFavorites((prev) => [res.data.favorite, ...prev]);
        showToast(`${weather.location.city} saved to favourites!`, 'success');
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not update favourites.'), 'error');
    } finally {
      setSavingFavorite(false);
    }
  };

  const handleRemoveFavorite = async (id) => {
    try {
      await api.delete(`/favorites/${id}`);
      setFavorites((prev) => prev.filter((f) => f._id !== id));
      showToast('Favourite city removed.', 'info');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not remove favourite.'), 'error');
    }
  };

  const handleClearHistory = async () => {
    setClearingHistory(true);
    try {
      await api.delete('/history');
      setHistory([]);
      showToast('Search history cleared.', 'info');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not clear search history.'), 'error');
    } finally {
      setClearingHistory(false);
    }
  };

  const conditionTheme = weather?.current?.condition?.toLowerCase() || 'clear';

  return (
    <div className={`dashboard-shell theme--${conditionTheme}`}>
      <Navbar />

      <main className="dashboard-main">
        {/* Search & Controls Bar */}
        <section className="card search-bar-card" aria-label="Weather Search Controls">
          <form onSubmit={handleSearchSubmit} className="search-form">
            <div className="search-input-wrap">
              <Search size={18} className="search-input-icon" aria-hidden="true" />
              <label htmlFor="city-search-input" className="sr-only">
                Search city name
              </label>
              <input
                id="city-search-input"
                type="text"
                className="search-input"
                placeholder="Search city (e.g., Kanpur, Lucknow, Delhi, Mumbai, Dehradun)..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>

            <div className="search-actions">
              <button
                type="submit"
                className="btn btn--primary"
                disabled={weatherLoading}
              >
                <Search size={16} />
                <span>{weatherLoading ? 'Searching...' : 'Search'}</span>
              </button>

              <button
                type="button"
                className="btn btn--secondary"
                onClick={handleUseMyLocation}
                disabled={weatherLoading}
                title="Fetch weather for your current location"
              >
                <LocateFixed size={16} />
                <span className="hide-xs">Use My Location</span>
              </button>

              <div className="unit-switch" role="group" aria-label="Temperature unit">
                <button
                  type="button"
                  className={`unit-btn ${units === 'metric' ? 'unit-btn--active' : ''}`}
                  onClick={() => handleUnitChange('metric')}
                  aria-pressed={units === 'metric'}
                >
                  °C
                </button>
                <button
                  type="button"
                  className={`unit-btn ${units === 'imperial' ? 'unit-btn--active' : ''}`}
                  onClick={() => handleUnitChange('imperial')}
                  aria-pressed={units === 'imperial'}
                >
                  °F
                </button>
              </div>
            </div>
          </form>

          <div className="quick-cities" aria-label="Suggested cities">
            <span className="quick-cities__label">Quick lookup:</span>
            {SUGGESTED_CITIES.map((cityName) => (
              <button
                key={cityName}
                type="button"
                className={`chip ${
                  weather?.location?.city?.toLowerCase() === cityName.toLowerCase()
                    ? 'chip--active'
                    : ''
                }`}
                onClick={() => handleSelectCity(cityName)}
              >
                {cityName}
              </button>
            ))}
          </div>
        </section>

        {/* Main Content Grid */}
        <div className="dashboard-grid">
          <div className="dashboard-primary">
            {weatherLoading ? (
              <div className="card skeleton-weather" aria-busy="true" aria-label="Loading weather">
                <div className="skeleton-line skeleton-line--lg" />
                <div className="skeleton-line skeleton-line--md" />
                <div className="skeleton-hero" />
                <div className="skeleton-metrics">
                  <div className="skeleton-box" />
                  <div className="skeleton-box" />
                  <div className="skeleton-box" />
                  <div className="skeleton-box" />
                  <div className="skeleton-box" />
                  <div className="skeleton-box" />
                </div>
              </div>
            ) : weatherError ? (
              <div className="card error-state" role="alert">
                <AlertTriangle size={36} className="error-state__icon" />
                <h2>Could not load weather</h2>
                <p>{weatherError}</p>
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => fetchWeather({ city: 'Kanpur' }, units)}
                >
                  Load Kanpur Weather
                </button>
              </div>
            ) : weather ? (
              <>
                <CurrentWeatherCard
                  weather={weather}
                  isSaved={Boolean(currentFavorite)}
                  savingFavorite={savingFavorite}
                  onToggleFavorite={handleToggleFavorite}
                />
                <ForecastSection forecast={weather.forecast} units={weather.units} />
              </>
            ) : (
              <div className="card empty-state">
                <CloudSun size={40} className="text-accent" />
                <h2>Search for a city</h2>
                <p>Enter a city name above or use your current location to view the forecast.</p>
              </div>
            )}
          </div>

          <aside className="dashboard-sidebar">
            <FavoritesPanel
              favorites={favorites}
              loading={favoritesLoading}
              activeCity={weather?.location?.city}
              onSelectCity={handleSelectCity}
              onRemoveFavorite={handleRemoveFavorite}
            />
            <HistoryPanel
              history={history}
              loading={historyLoading}
              clearing={clearingHistory}
              onSelectCity={handleSelectCity}
              onClearHistory={handleClearHistory}
            />
          </aside>
        </div>
      </main>
    </div>
  );
}
