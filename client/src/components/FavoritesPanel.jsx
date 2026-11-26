import { Bookmark, MapPin, Trash2 } from 'lucide-react';

export default function FavoritesPanel({
  favorites = [],
  loading,
  activeCity,
  onSelectCity,
  onRemoveFavorite,
}) {
  return (
    <section className="card side-panel" aria-label="Favourite Cities">
      <div className="section-header">
        <div className="section-title-row">
          <Bookmark size={18} className="text-accent" />
          <h2 className="section-title">Favourite Cities</h2>
        </div>
        <span className="count-pill">{favorites.length}</span>
      </div>

      {loading ? (
        <div className="skeleton-list">
          <div className="skeleton-row" />
          <div className="skeleton-row" />
        </div>
      ) : favorites.length === 0 ? (
        <div className="empty-state empty-state--compact">
          <p className="empty-state__title">No saved cities yet</p>
          <p className="empty-state__desc">
            Search for a city and click <strong>Save City</strong> to pin it here for one-click access.
          </p>
        </div>
      ) : (
        <ul className="panel-list">
          {favorites.map((fav) => {
            const isActive =
              activeCity && activeCity.toLowerCase() === fav.city.toLowerCase();
            return (
              <li key={fav._id} className={`panel-item ${isActive ? 'panel-item--active' : ''}`}>
                <button
                  type="button"
                  className="panel-item__main"
                  onClick={() => onSelectCity(fav.city)}
                >
                  <MapPin size={15} className="text-accent" />
                  <span className="panel-item__city">
                    {fav.city}, <span className="panel-item__country">{fav.country}</span>
                  </span>
                </button>
                <button
                  type="button"
                  className="icon-btn icon-btn--danger"
                  onClick={() => onRemoveFavorite(fav._id)}
                  aria-label={`Remove ${fav.city} from favourites`}
                  title="Remove favourite"
                >
                  <Trash2 size={15} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
