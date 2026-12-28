import { type ReactNode, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import triiziLogo from '../assets/triizi-logo.png';
import { formatIndianPhone } from '../lib/api';
import { useAuth } from '../lib/auth';
import { IconInbox, IconLogout, IconMenu, IconPlus, IconTruck } from './PortalIcons';

export interface PortalNavItem {
  key: string;
  label: string;
  to?: string;
  icon: 'truck' | 'plus' | 'inbox';
  active: boolean;
  onClick?: () => void;
}

interface PortalShellProps {
  navItems: PortalNavItem[];
  isOps?: boolean;
  children: ReactNode;
}

function renderNavIcon(icon: PortalNavItem['icon']) {
  if (icon === 'plus') return <IconPlus size={17} />;
  if (icon === 'inbox') return <IconInbox size={17} />;
  return <IconTruck size={17} />;
}

export function PortalShell({ navItems, isOps = false, children }: PortalShellProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSignOut = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const displayName = user?.company?.trim() || (isOps ? 'Triizi Dispatch' : 'Triizi Client');
  const displayPhone = user?.phone ? formatIndianPhone(user.phone) : '';

  return (
    <div className="portal-shell">
      {/* Mobile / Tablet top navigation bar */}
      <header className="portal-topbar">
        <div className="portal-topbar__brand">
          <Link to="/" className="portal-brand-link" aria-label="Triizi home">
            <img src={triiziLogo} alt="Triizi" className="portal-brand-logo" width={114} height={24} />
          </Link>
          {isOps && <span className="ops-badge">OPS</span>}
        </div>

        <button
          type="button"
          className="portal-topbar__toggle"
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          <IconMenu size={20} open={mobileOpen} />
        </button>
      </header>

      {/* Mobile / Tablet compact pill nav */}
      <nav className={`portal-mobile-nav ${mobileOpen ? 'portal-mobile-nav--open' : ''}`} aria-label="Portal navigation">
        {navItems.map((item) =>
          item.to ? (
            <Link
              key={item.key}
              to={item.to}
              className={`portal-nav-item ${item.active ? 'portal-nav-item--active' : ''}`}
              onClick={() => setMobileOpen(false)}
            >
              {renderNavIcon(item.icon)}
              <span>{item.label}</span>
            </Link>
          ) : (
            <button
              key={item.key}
              type="button"
              className={`portal-nav-item ${item.active ? 'portal-nav-item--active' : ''}`}
              onClick={() => {
                item.onClick?.();
                setMobileOpen(false);
              }}
            >
              {renderNavIcon(item.icon)}
              <span>{item.label}</span>
            </button>
          ),
        )}
        <div className="portal-mobile-user">
          <div className="portal-user-card__copy">
            <span className="portal-user-card__name">{displayName}</span>
            {displayPhone && <span className="portal-user-card__phone">{displayPhone}</span>}
          </div>
          <button type="button" className="portal-signout-btn" onClick={handleSignOut}>
            <IconLogout size={14} />
            <span>Sign out</span>
          </button>
        </div>
      </nav>

      {/* Desktop / XL fixed sidebar */}
      <aside className="portal-sidebar" aria-label="Portal sidebar">
        <div className="portal-sidebar__top">
          <div className="portal-sidebar__brand">
            <Link to="/" className="portal-brand-link" aria-label="Triizi home">
              <img src={triiziLogo} alt="Triizi" className="portal-brand-logo" width={114} height={24} />
            </Link>
            {isOps && <span className="ops-badge">OPS</span>}
          </div>

          <nav className="portal-sidebar__nav" aria-label="Portal navigation">
            {navItems.map((item) =>
              item.to ? (
                <Link
                  key={item.key}
                  to={item.to}
                  className={`portal-nav-item ${item.active ? 'portal-nav-item--active' : ''}`}
                >
                  {renderNavIcon(item.icon)}
                  <span>{item.label}</span>
                </Link>
              ) : (
                <button
                  key={item.key}
                  type="button"
                  className={`portal-nav-item ${item.active ? 'portal-nav-item--active' : ''}`}
                  onClick={item.onClick}
                >
                  {renderNavIcon(item.icon)}
                  <span>{item.label}</span>
                </button>
              ),
            )}
          </nav>
        </div>

        <div className="portal-user-card">
          <div className="portal-user-card__copy">
            <span className="portal-user-card__name">{displayName}</span>
            {displayPhone && <span className="portal-user-card__phone">{displayPhone}</span>}
          </div>
          <button type="button" className="portal-signout-btn" onClick={handleSignOut}>
            <IconLogout size={14} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main fluid workspace */}
      <main className="portal-main">
        <div className="portal-main__inner">{children}</div>
      </main>
    </div>
  );
}
