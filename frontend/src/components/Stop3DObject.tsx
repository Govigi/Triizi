import stopPickup from '../assets/stop-01-pickup.png';
import stopLoad from '../assets/stop-02-load.png';
import stopDispatch from '../assets/stop-03-dispatch.png';
import stopTransit from '../assets/stop-04-transit.png';
import stopDeliver from '../assets/stop-05-deliver.png';

export type StopObjectKind = 'pickup' | 'load' | 'dispatch' | 'transit' | 'deliver';

const STOP_IMAGES: Record<StopObjectKind, string> = {
  pickup: stopPickup,
  load: stopLoad,
  dispatch: stopDispatch,
  transit: stopTransit,
  deliver: stopDeliver,
};

export function Stop3DObject({ kind }: { kind: StopObjectKind }) {
  return (
    <div className="stop-obj" aria-hidden="true">
      <img
        src={STOP_IMAGES[kind]}
        alt=""
        className="stop-obj__img"
        width={96}
        height={96}
        loading="lazy"
      />
    </div>
  );
}
