import { useState } from 'react';
import { CloudSun, LogOut, Menu, X, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const firstName = user?.name?.split(' ')[0] || 'User';

  return (
    <header className="navbar">
      <div className="navbar__inner">
        <div className="navbar__brand">
          <div className="brand-badge" aria-hidden="true">
            <CloudSun size={22} />
          </div>
          <div>
            <span className="brand-name">SkyCast</span>
            <span className="brand-tagline">Weather Intelligence</span>
          </div>
        </div>

        <div className="navbar__center">
          <span className="navbar__date">{todayFormatted}</span>
        </div>

        <div className="navbar__actions">
          <div className="user-pill" title={user?.email || ''}>
            <UserIcon size={15} aria-hidden="true" />
            <span>Hello, {firstName}</span>
          </div>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={logout}
            aria-label="Logout"
          >
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>

        <button
          type="button"
          className="navbar__mobile-toggle"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {menuOpen && (
        <div className="navbar__mobile-drawer">
          <div className="mobile-drawer__meta">
            <p className="mobile-drawer__greeting">Hello, {user?.name || 'User'}</p>
            <p className="mobile-drawer__email">{user?.email}</p>
            <p className="mobile-drawer__date">{todayFormatted}</p>
          </div>
          <button
            type="button"
            className="btn btn--danger-outline btn--full"
            onClick={() => {
              setMenuOpen(false);
              logout();
            }}
          >
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      )}
    </header>
  );
}
