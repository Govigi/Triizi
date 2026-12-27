import { SERVICES } from '../data/siteContent';

export function ServicesSection() {
  return (
    <section id="services" className="band band--light">
      <div className="rail-inner services">
        <div className="services__wrap">
          <div className="section-header-split">
            <div className="section-header-copy">
              <p className="eyebrow eyebrow--light">2PL SERVICES</p>
              <h2 className="display-heading">Built for your supply chain.</h2>
            </div>
            <p className="section-intro section-intro--light">
              End-to-end goods movement operated by Triizi drivers, vehicles, and dispatch teams —
              never rented out.
            </p>
          </div>

          <div className="services__grid">
            {SERVICES.map((svc) => (
              <article key={svc.num} className="service-card">
                <span className="service-card__num">{svc.num}</span>
                <h3 className="service-card__title">{svc.title}</h3>
                <p className="service-card__desc">{svc.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
