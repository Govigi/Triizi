import { useState } from 'react';
import { FLEET_CLASSES } from '../data/siteContent';

export function FleetSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeVehicle = FLEET_CLASSES[activeIndex];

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
              Operated by Triizi drivers for managed 2PL transport — select the load profile, we
              handle the rest.
            </p>
          </div>

          <div className="fleet-showcase">
            <div className="fleet-tabs" role="tablist" aria-label="Electric cargo classes">
              {FLEET_CLASSES.map((item, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={item.tabLabel}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`fleet-tabs__btn ${isActive ? 'is-active' : ''}`}
                    onClick={() => setActiveIndex(idx)}
                  >
                    {item.tabLabel}
                  </button>
                );
              })}
            </div>

            <div className="fleet-showcase__body" role="tabpanel">
              <div
                className={`fleet-stage ${activeVehicle.transparent ? 'fleet-stage--transparent' : 'fleet-stage--feathered'}`}
              >
                <span className="fleet-stage__floor" aria-hidden="true" />
                <span className="fleet-stage__glow" aria-hidden="true" />
                <span className="fleet-stage__shadow" aria-hidden="true" />
                <img
                  key={activeVehicle.tabLabel}
                  src={activeVehicle.image}
                  alt={activeVehicle.alt}
                  className="fleet-stage__img"
                  width={735}
                  height={661}
                />
              </div>

              <div className="fleet-spec">
                <h3 className="fleet-spec__title">{activeVehicle.title}</h3>

                <div className="fleet-spec__block">
                  <span className="fleet-spec__label">CARGO CLASS</span>
                  <span className="fleet-spec__payload">{activeVehicle.cargoClass}</span>
                </div>

                <div className="fleet-spec__block fleet-spec__block--divided">
                  <span className="fleet-spec__label">BEST FOR</span>
                  <span className="fleet-spec__best">{activeVehicle.bestFor}</span>
                </div>

                <a href="#contact" className="btn btn--primary fleet-spec__cta">
                  Plan this route
                </a>
              </div>
            </div>

            <div className="fleet-capacity" aria-label="Payload capacity steps">
              {FLEET_CLASSES.map((item, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={item.tabLabel}
                    type="button"
                    className={`fleet-capacity__step ${isActive ? 'is-active' : ''}`}
                    onClick={() => setActiveIndex(idx)}
                  >
                    <span className="fleet-capacity__track" aria-hidden="true" />
                    <span className="fleet-capacity__label">{item.cargoClass}</span>
                  </button>
                );
              })}
            </div>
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
