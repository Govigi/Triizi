import { FLEET_CLASSES } from '../data/siteContent';

export function FleetSection() {
  return (
    <section id="fleet" className="band band--dark">
      <div className="rail-inner fleet">
        <div className="fleet__wrap">
          <div className="section-header-split">
            <div className="section-header-copy">
              <p className="eyebrow eyebrow--dark">CARGO CLASSES WE OPERATE</p>
              <h2 className="display-heading">Matched to your cargo.</h2>
            </div>
            <p className="section-intro section-intro--dark">
              Operated by Triizi drivers for managed electric transport — choose the cargo body
              and capacity your route requires.
            </p>
          </div>

          <div className="fleet-grid">
            {FLEET_CLASSES.map((item) => (
              <article key={item.num} className="fleet-card">
                <div className="fleet-card__media">
                  <img
                    src={item.image}
                    alt={item.alt}
                    className="fleet-card__img"
                    width={576}
                    height={360}
                    loading="lazy"
                  />
                </div>

                <div className="fleet-card__body">
                  <div className="fleet-card__meta">
                    <span className="fleet-card__num">{item.num}</span>
                    <span className="fleet-card__pill">{item.cargoClass}</span>
                  </div>

                  <h3 className="fleet-card__title">{item.title}</h3>

                  <div className="fleet-card__footer">
                    <span className="fleet-card__best">{item.bestFor}</span>
                    <a href="#contact" className="fleet-card__cta">
                      Plan route →
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <p className="fleet__footnote">
            *Indicative payload classes operated by Triizi drivers — final vehicle allocation
            depends on route distance, cargo dimensions, and SLA.
          </p>
        </div>
      </div>
    </section>
  );
}
