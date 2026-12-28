import { HERO_CONTENT } from '../data/siteContent';

export function HeroSection() {
  return (
    <section id="top" className="band band--dark hero-band">
      <div className="rail-inner hero">
        <div className="hero__grid">
          <div className="hero__copy">
            <p className="eyebrow eyebrow--dark">{HERO_CONTENT.eyebrow}</p>
            <h1
              className="hero__headline"
              data-route-point="hero-start"
              data-route-surface="dark"
            >
              {HERO_CONTENT.headlineLine1}
              <br />
              {HERO_CONTENT.headlineLine2}
            </h1>
            <p className="hero__lead">{HERO_CONTENT.lead}</p>
            <div className="hero__actions" data-route-hero-cta>
              <a href="#contact" className="btn btn--primary">
                {HERO_CONTENT.primaryCta}
              </a>
              <a href="#how-it-works" className="btn btn--ghost-dark">
                {HERO_CONTENT.secondaryCta}
              </a>
            </div>
          </div>

          <div className="hero__visual" data-route-hero-truck>
            <img
              src={HERO_CONTENT.heroImage}
              alt={HERO_CONTENT.heroImageAlt}
              width={735}
              height={661}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
