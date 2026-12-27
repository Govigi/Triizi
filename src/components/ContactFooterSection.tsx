import { type FormEvent, useState } from 'react';
import logoMark from '../assets/triizi-logo-mark.png';
import { FOOTER_CONTENT, NAV_LINKS, ROUTE_STOPS } from '../data/siteContent';

export function ContactFooterSection() {
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [routes, setRoutes] = useState('');
  const [status, setStatus] = useState<{ kind: 'idle' | 'error' | 'sent'; mailtoHref?: string }>({
    kind: 'idle',
  });

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleanCompany = company.trim();
    const cleanEmail = email.trim();
    const cleanRoutes = routes.trim();

    if (!cleanCompany || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || !cleanRoutes) {
      setStatus({ kind: 'error' });
      return;
    }

    const subject = encodeURIComponent(`2PL Electric Route Inquiry — ${cleanCompany}`);
    const body = encodeURIComponent(
      `Company: ${cleanCompany}\nWork email: ${cleanEmail}\n\nShipment routes & volume:\n${cleanRoutes}`,
    );
    setStatus({
      kind: 'sent',
      mailtoHref: `mailto:${FOOTER_CONTENT.email}?subject=${subject}&body=${body}`,
    });
  };

  return (
    <>
      <section id="contact" className="band band--light">
        <div className="rail-inner contact">
          <div className="contact__grid">
            <div className="contact__copy">
              <p className="eyebrow eyebrow--light">PARTNER WITH TRIIZI</p>
              <h2 className="display-heading">
                Ready to electrify
                <br />
                your 2PL routes?
              </h2>
              <p className="contact__lead">
                Share your origin and destination hubs, goods type, and daily load volume — our
                operations team will propose a managed electric route plan.
              </p>
            </div>

            <form className="contact-form" onSubmit={handleSubmit} noValidate>
              <div className="contact-form__row">
                <label className="field">
                  <span className="field__label">Company name</span>
                  <input
                    className="field__input"
                    type="text"
                    name="company"
                    autoComplete="organization"
                    required
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Enter company name"
                  />
                </label>

                <label className="field">
                  <span className="field__label">Work email</span>
                  <input
                    className="field__input"
                    type="email"
                    name="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                  />
                </label>
              </div>

              <label className="field">
                <span className="field__label">Shipment routes &amp; volume</span>
                <textarea
                  className="field__textarea"
                  name="routes"
                  required
                  value={routes}
                  onChange={(e) => setRoutes(e.target.value)}
                  placeholder="Origin & destination hubs, goods category, daily load & dispatch window…"
                />
              </label>

              <button type="submit" className="btn btn--primary btn--full">
                Plan your routes
              </button>

              {status.kind === 'error' && (
                <p className="form-status form-status--error" role="alert">
                  Please enter your company name, a valid work email, and your shipment route
                  details.
                </p>
              )}

              {status.kind === 'sent' && status.mailtoHref && (
                <p className="form-status" role="status">
                  Route details prepared for Triizi Operations.{' '}
                  <a href={status.mailtoHref}>Open draft in your email client →</a>
                </p>
              )}
            </form>
          </div>
        </div>
      </section>

      <footer className="band band--dark">
        <div className="rail-inner site-footer">
          <div className="site-footer__wrap">
            <div className="site-footer__top">
              <div>
                <div className="brand-lockup">
                  <img src={logoMark} alt="" className="brand-lockup__mark" width={28} height={22} />
                  <span className="brand-lockup__name">Triizi Energy</span>
                </div>
                <p className="footer-tagline">{FOOTER_CONTENT.tagline}</p>
              </div>

              <div className="footer-col">
                <h3 className="footer-col__heading">Journey</h3>
                {ROUTE_STOPS.map((stop) => (
                  <a key={stop.id} href="#how-it-works">
                    {stop.title}
                  </a>
                ))}
              </div>

              <div className="footer-col">
                <h3 className="footer-col__heading">Company</h3>
                {NAV_LINKS.filter((l) => l.href !== '#how-it-works').map((link) => (
                  <a key={link.href} href={link.href}>
                    {link.label}
                  </a>
                ))}
              </div>

              <div className="footer-col">
                <h3 className="footer-col__heading">Contact</h3>
                <a href={`mailto:${FOOTER_CONTENT.email}`}>{FOOTER_CONTENT.email}</a>
                <span>{FOOTER_CONTENT.location}</span>
              </div>
            </div>

            <div className="site-footer__bottom">
              <span>{FOOTER_CONTENT.copyright}</span>
              <span>PRIVACY  ·  TERMS</span>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
