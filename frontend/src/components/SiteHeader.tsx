import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import triiziLogo from '../assets/triizi-logo.png';
import { NAV_LINKS } from '../data/siteContent';
import { useAuth } from '../lib/auth';
import { IconMenu } from './PortalIcons';

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user } = useAuth();
  const portalHref = user ? (user.role === 'ops' ? '/ops' : '/shipments') : '/login';
  const portalLabel = user ? 'Portal' : 'Sign in';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <a href="#top" className="brand-lockup" aria-label="Triizi home">
          <img src={triiziLogo} alt="Triizi" className="brand-lockup__logo" width={132} height={28} />
        </a>

        <nav className="nav-links" aria-label="Primary navigation">
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
        </nav>

        <div className="site-header__actions">
          <Link to={portalHref} className="site-header__signin">
            {portalLabel}
          </Link>
          <a href="#contact" className="btn btn--primary btn--sm site-header__cta">
            Partner with us
          </a>
        </div>

        <div className="site-header__mobile-actions">
          <Link to={portalHref} className="site-header__signin site-header__signin--mobile">
            {portalLabel}
          </Link>
          <button
            type="button"
            className="nav-toggle"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <IconMenu size={20} open={menuOpen} />
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav id="mobile-nav-drawer" className="mobile-drawer" aria-label="Mobile navigation">
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href} onClick={() => setMenuOpen(false)}>
              {link.label}
            </a>
          ))}
          <Link to={portalHref} onClick={() => setMenuOpen(false)}>
            {portalLabel}
          </Link>
          <a
            href="#contact"
            className="btn btn--primary btn--full"
            onClick={() => setMenuOpen(false)}
          >
            Partner with us
          </a>
        </nav>
      )}
    </header>
  );
}
