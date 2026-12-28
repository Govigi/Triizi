import { type FormEvent, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IconLeaf } from '../components/PortalIcons';
import { PortalShell } from '../components/PortalShell';
import { FLEET_CLASSES } from '../data/siteContent';
import { apiFetch, estimateCo2SavedKg, formatShortHub, type Shipment } from '../lib/api';

const VEHICLE_TILES = [
  { short: 'Cargo 3W', capacity: 'Up to 500 kg', value: FLEET_CLASSES[0].title },
  { short: 'City Van EV', capacity: 'Up to 1.5 T', value: FLEET_CLASSES[1].title },
  { short: 'Heavy EV', capacity: '3.5 – 25+ T', value: FLEET_CLASSES[2].title },
  { short: 'Reefer EV', capacity: '1 – 12 T', value: FLEET_CLASSES[3].title },
  { short: 'Tanker EV', capacity: '2 – 18 KL', value: FLEET_CLASSES[4].title },
  { short: 'Flatbed EV', capacity: '10 – 28 T', value: FLEET_CLASSES[5].title },
];

export function NewShipmentPage() {
  const navigate = useNavigate();

  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [vehicleClass, setVehicleClass] = useState<string>(FLEET_CLASSES[3].title);
  const [cargoType, setCargoType] = useState('');
  const [weightKg, setWeightKg] = useState('2400');
  const [pickupWindow, setPickupWindow] = useState('Today, 14:00 – 16:00');
  const [distanceKm, setDistanceKm] = useState('44');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const numericWeight = Number(weightKg.replace(/,/g, '')) || 0;
  const numericDistance = Number(distanceKm) || 0;
  const co2Saved = useMemo(
    () => estimateCo2SavedKg(numericDistance || 120, numericWeight),
    [numericDistance, numericWeight],
  );

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage('');

    if (origin.trim().length < 2 || destination.trim().length < 2) {
      setErrorMessage('Please enter both pickup and drop hubs.');
      return;
    }
    if (cargoType.trim().length < 2) {
      setErrorMessage('Please enter your cargo type.');
      return;
    }
    if (numericWeight < 1 || numericWeight > 50000) {
      setErrorMessage('Weight must be between 1 and 50,000 kg.');
      return;
    }
    if (numericDistance < 1 || numericDistance > 3000) {
      setErrorMessage('Estimated distance must be between 1 and 3,000 km.');
      return;
    }

    setSubmitting(true);
    try {
      const { ok, data } = await apiFetch<{
        success?: boolean;
        shipment?: Shipment;
        message?: string;
      }>('/shipments', {
        method: 'POST',
        body: {
          origin: origin.trim(),
          destination: destination.trim(),
          cargoType: cargoType.trim(),
          vehicleClass,
          weightKg: Math.round(numericWeight),
          pickupWindow: pickupWindow.trim(),
          distanceKm: Math.round(numericDistance),
        },
      });

      if (!ok || !data.shipment) {
        setErrorMessage(data.message || 'Could not create booking. Please check your inputs.');
        return;
      }

      navigate(`/shipments/${data.shipment.id}`, { replace: true });
    } catch {
      setErrorMessage('Unable to reach the Triizi API.');
    } finally {
      setSubmitting(false);
    }
  };

  const summaryRoute =
    origin.trim() && destination.trim()
      ? `${formatShortHub(origin)} → ${formatShortHub(destination)}`
      : 'Pickup → Drop hub';

  const summaryLoad = `${numericWeight > 0 ? numericWeight.toLocaleString('en-IN') : '0'} kg · ${
    cargoType.trim() || 'Cargo details'
  }`;

  return (
    <PortalShell
      navItems={[
        { key: 'shipments', label: 'Shipments', to: '/shipments', icon: 'truck', active: false },
        { key: 'book', label: 'Book route', to: '/shipments/new', icon: 'plus', active: true },
      ]}
    >
      <div className="portal-header">
        <div className="portal-header__copy">
          <h1 className="portal-title">Book electric route</h1>
          <p className="portal-subtitle">
            Dispatch an electric load across our managed corridors.
          </p>
        </div>
      </div>

      <form className="booking-layout" onSubmit={handleSubmit} noValidate>
        <div className="booking-steps">
          <section className="portal-card">
            <h2 className="portal-card__title">1 · Route</h2>
            <div className="portal-form-row">
              <label className="portal-field">
                <span className="portal-field__label">Pickup hub</span>
                <input
                  className="portal-input"
                  type="text"
                  required
                  disabled={submitting}
                  placeholder="Genome Valley, Turkapally"
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                />
              </label>

              <label className="portal-field">
                <span className="portal-field__label">Drop hub</span>
                <input
                  className="portal-input"
                  type="text"
                  required
                  disabled={submitting}
                  placeholder="Nampally Pharma Depot"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                />
              </label>
            </div>
          </section>

          <section className="portal-card">
            <h2 className="portal-card__title">2 · Vehicle &amp; cargo</h2>

            <div className="vehicle-tiles" role="radiogroup" aria-label="Vehicle class">
              {VEHICLE_TILES.map((tile) => {
                const selected = vehicleClass === tile.value;
                return (
                  <button
                    key={tile.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={submitting}
                    className={`vehicle-tile ${selected ? 'vehicle-tile--selected' : ''}`}
                    onClick={() => setVehicleClass(tile.value)}
                  >
                    <span className="vehicle-tile__name">{tile.short}</span>
                    <span className="vehicle-tile__cap">{tile.capacity}</span>
                  </button>
                );
              })}
            </div>

            <div className="portal-form-row">
              <label className="portal-field">
                <span className="portal-field__label">Cargo type</span>
                <input
                  className="portal-input"
                  type="text"
                  required
                  disabled={submitting}
                  placeholder="Cold-chain pharma (2–8°C)"
                  value={cargoType}
                  onChange={(e) => setCargoType(e.target.value)}
                />
              </label>

              <label className="portal-field">
                <span className="portal-field__label">Weight (kg)</span>
                <input
                  className="portal-input"
                  type="number"
                  min={1}
                  max={50000}
                  required
                  disabled={submitting}
                  placeholder="2400"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                />
              </label>
            </div>
          </section>

          <section className="portal-card">
            <h2 className="portal-card__title">3 · Pickup window</h2>
            <div className="portal-form-row">
              <label className="portal-field">
                <span className="portal-field__label">Preferred slot</span>
                <input
                  className="portal-input"
                  type="text"
                  required
                  disabled={submitting}
                  placeholder="Today, 14:00 – 16:00"
                  value={pickupWindow}
                  onChange={(e) => setPickupWindow(e.target.value)}
                />
              </label>

              <label className="portal-field">
                <span className="portal-field__label">Est. distance (km)</span>
                <input
                  className="portal-input"
                  type="number"
                  min={1}
                  max={3000}
                  required
                  disabled={submitting}
                  placeholder="44"
                  value={distanceKm}
                  onChange={(e) => setDistanceKm(e.target.value)}
                />
              </label>
            </div>
          </section>
        </div>

        <aside className="trip-summary" aria-label="Trip summary">
          <h2 className="trip-summary__title">Trip summary</h2>

          <div className="trip-summary__item">
            <span className="trip-summary__label">Route</span>
            <span className="trip-summary__value">{summaryRoute}</span>
          </div>

          <div className="trip-summary__item">
            <span className="trip-summary__label">Vehicle</span>
            <span className="trip-summary__value">{vehicleClass}</span>
          </div>

          <div className="trip-summary__item">
            <span className="trip-summary__label">Load</span>
            <span className="trip-summary__value">{summaryLoad}</span>
          </div>

          <div className="trip-summary__item">
            <span className="trip-summary__label">Window</span>
            <span className="trip-summary__value">{pickupWindow || 'Flexible slot'}</span>
          </div>

          <div className="trip-summary__co2">
            <span className="trip-summary__co2-icon">
              <IconLeaf size={18} />
            </span>
            <div className="trip-summary__co2-copy">
              <span className="trip-summary__co2-val">{co2Saved.toFixed(1)} kg CO₂ avoided</span>
              <span className="trip-summary__co2-note">
                Estimated for {numericDistance || 120} km EV run
              </span>
            </div>
          </div>

          {errorMessage && (
            <p className="portal-alert portal-alert--error-dark" role="alert">
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            className="portal-btn portal-btn--primary portal-btn--full"
            disabled={submitting}
          >
            {submitting ? 'Confirming…' : 'Confirm booking'}
          </button>
        </aside>
      </form>
    </PortalShell>
  );
}
