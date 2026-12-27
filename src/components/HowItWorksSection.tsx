import { ROUTE_STOPS } from '../data/siteContent';
import { Stop3DObject } from './Stop3DObject';

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="band band--light" data-route-section="how">
      <div className="rail-inner how-it-works">
        <div className="how-it-works__wrap">
          <div className="section-header-split">
            <div className="section-header-copy">
              <p className="eyebrow eyebrow--light">How it works · One continuous route</p>
              <h2 className="display-heading">Five stops. One electric journey.</h2>
            </div>
            <p className="section-intro section-intro--light">
              Each shipment moves step by step across one continuous Triizi electric corridor.
            </p>
          </div>

          <ol className="stops-zigzag">
            {ROUTE_STOPS.map((stop) => (
              <li
                key={stop.id}
                className={`stop-step ${stop.crest ? 'stop-step--crest' : 'stop-step--trough'}`}
              >
                <div className="stop-step__wave-slot">
                  <div
                    className="stop-step__object-anchor"
                    data-route-stop-obj={stop.id}
                  >
                    <Stop3DObject kind={stop.kind} />
                  </div>
                </div>

                <div className="stop-step__copy">
                  <div className="stop-step__head">
                    <span className="stop-step__num">{stop.num}</span>
                    <h3 className="stop-step__title">{stop.title}</h3>
                  </div>
                  <p className="stop-step__desc">{stop.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
