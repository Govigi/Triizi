import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  IconCheck,
  IconChevronLeft,
  IconPhone,
  IconUpload,
} from '../components/PortalIcons';
import { PortalShell } from '../components/PortalShell';
import {
  apiFetch,
  formatRelativeTime,
  formatTimeShort,
  getStageMeta,
  type Shipment,
  type ShipmentEvent,
  STAGE_ORDER,
} from '../lib/api';
import { useAuth } from '../lib/auth';

export function ShipmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [events, setEvents] = useState<ShipmentEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const fetchDetail = useCallback(
    async (silent = false) => {
      if (!id) return;
      if (!silent) setLoading(true);
      try {
        const { ok, data } = await apiFetch<{
          success?: boolean;
          shipment?: Shipment;
          events?: ShipmentEvent[];
          message?: string;
        }>(`/shipments/${id}`);

        if (!ok || !data.shipment) {
          if (!silent) setErrorMessage(data.message || 'Shipment not found.');
          return;
        }
        setShipment(data.shipment);
        setEvents(data.events ?? []);
        setErrorMessage('');
      } catch {
        if (!silent) setErrorMessage('Unable to load shipment details.');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [id],
  );

  useEffect(() => {
    void fetchDetail(false);
  }, [fetchDetail]);

  // ponytail: 15s polling for POC; upgrade to SSE/WebSockets when GPS telemetry exists
  useEffect(() => {
    if (!shipment || shipment.stage === 'deliver') return;
    const timer = window.setInterval(() => {
      void fetchDetail(true);
    }, 15000);
    return () => window.clearInterval(timer);
  }, [shipment, fetchDetail]);

  const isOps = user?.role === 'ops';
  const navItems = isOps
    ? [
        { key: 'loads', label: 'Active loads', to: '/ops', icon: 'truck' as const, active: true },
        { key: 'inquiries', label: 'Inquiries', to: '/ops?tab=inquiries', icon: 'inbox' as const, active: false },
      ]
    : [
        { key: 'shipments', label: 'Shipments', to: '/shipments', icon: 'truck' as const, active: true },
        { key: 'book', label: 'Book route', to: '/shipments/new', icon: 'plus' as const, active: false },
      ];

  const backTo = isOps ? '/ops' : '/shipments';
  const backLabel = isOps ? 'All active loads' : 'All shipments';

  if (loading) {
    return (
      <PortalShell navItems={navItems} isOps={isOps}>
        <div className="portal-card" aria-busy="true">
          <p className="portal-subtitle">Loading shipment details…</p>
        </div>
      </PortalShell>
    );
  }

  if (errorMessage || !shipment) {
    return (
      <PortalShell navItems={navItems} isOps={isOps}>
        <Link to={backTo} className="back-link">
          <IconChevronLeft size={15} />
          <span>{backLabel}</span>
        </Link>
        <p className="portal-alert portal-alert--error" role="alert">
          {errorMessage || 'Shipment not found.'}
        </p>
      </PortalShell>
    );
  }

  const meta = getStageMeta(shipment.stage);
  const progressPct = ((meta.step - 1) / (STAGE_ORDER.length - 1)) * 100;
  const stageTimeMap = new Map<string, string>();
  for (const ev of events) {
    stageTimeMap.set(ev.stage, formatTimeShort(ev.createdAt));
  }
  const reverseEvents = [...events].reverse();
  const isDelivered = shipment.stage === 'deliver';
  const etaHeadline = isDelivered
    ? 'Delivered'
    : shipment.etaText.toLowerCase().startsWith('eta ')
      ? `Arriving in ${shipment.etaText.slice(4)}`
      : shipment.etaText;

  return (
    <PortalShell navItems={navItems} isOps={isOps}>
      <Link to={backTo} className="back-link">
        <IconChevronLeft size={15} />
        <span>{backLabel}</span>
      </Link>

      <div className="detail-header">
        <div className="detail-header__left">
          <div className="detail-header__title-row">
            <h1 className="portal-title">{shipment.refCode}</h1>
            <span className={`status-pill status-pill--${meta.tone}`}>
              <span className="status-pill__dot" />
              <span>{meta.label}</span>
            </span>
          </div>
          <p className="detail-header__corridor">
            {shipment.origin} → {shipment.destination}
          </p>
        </div>

        <div className="detail-header__right">
          <span className="detail-header__eta">{etaHeadline}</span>
          <span className="detail-header__updated">{formatRelativeTime(shipment.updatedAt)}</span>
        </div>
      </div>

      {/* 5-Stop Stepper */}
      <section className="stepper-card" aria-label="Shipment route progress">
        <div className="stepper-rail">
          <div className="stepper-track" aria-hidden="true">
            <div
              className={`stepper-track__fill ${isDelivered ? 'stepper-track__fill--green' : ''}`}
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <ol className="stepper-stops">
            {STAGE_ORDER.map((stageKey, index) => {
              const stepNum = index + 1;
              const isCompleted = stepNum < meta.step || (isDelivered && stepNum === meta.step);
              const isCurrent = stepNum === meta.step && !isDelivered;
              const sMeta = getStageMeta(stageKey);
              const timeText =
                stageTimeMap.get(stageKey) || (isCurrent ? 'Now' : isCompleted ? 'Done' : 'Pending');

              return (
                <li
                  key={stageKey}
                  className={`stepper-stop ${isCurrent ? 'stepper-stop--current' : ''} ${
                    isCompleted ? 'stepper-stop--done' : ''
                  }`}
                >
                  <span className="stepper-dot" aria-hidden="true">
                    {isCompleted && <IconCheck size={14} />}
                    {isCurrent && <span className="stepper-dot__inner" />}
                  </span>
                  <div className="stepper-stop__copy">
                    <span className="stepper-stop__label">{sMeta.shortLabel}</span>
                    <span
                      className={`stepper-stop__time ${
                        isCurrent ? 'stepper-stop__time--red' : ''
                      }`}
                    >
                      {timeText}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <div className="detail-grid">
        <section className="portal-card">
          <h2 className="portal-card__title">Live updates</h2>

          {reverseEvents.length === 0 ? (
            <p className="portal-subtitle">No milestone updates logged yet.</p>
          ) : (
            <ol className="timeline-list">
              {reverseEvents.map((ev, index) => {
                const evMeta = getStageMeta(ev.stage);
                const isLatest = index === 0;
                return (
                  <li key={ev.id} className="timeline-item">
                    <span
                      className={`timeline-dot ${
                        isLatest
                          ? isDelivered
                            ? 'timeline-dot--green'
                            : 'timeline-dot--red'
                          : ''
                      }`}
                      aria-hidden="true"
                    />
                    <div className="timeline-item__copy">
                      <span
                        className={`timeline-item__stage ${
                          isLatest
                            ? isDelivered
                              ? 'timeline-item__stage--green'
                              : 'timeline-item__stage--red'
                            : ''
                        }`}
                      >
                        {evMeta.shortLabel}
                      </span>
                      <span className="timeline-item__note">{ev.note}</span>
                    </div>
                    <span className="timeline-item__time">{formatTimeShort(ev.createdAt)}</span>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <div className="detail-side">
          <section className="portal-card">
            <h2 className="portal-card__title">Shipment details</h2>
            <dl className="detail-specs">
              <div className="detail-spec">
                <dt>Vehicle</dt>
                <dd>{shipment.vehicleClass}</dd>
              </div>
              <div className="detail-spec">
                <dt>Cargo</dt>
                <dd>
                  {shipment.cargoType} · {shipment.weightKg.toLocaleString('en-IN')} kg
                </dd>
              </div>
              <div className="detail-spec">
                <dt>Distance</dt>
                <dd>{shipment.distanceKm} km</dd>
              </div>
              <div className="detail-spec">
                <dt>CO₂ avoided</dt>
                <dd className="detail-spec__green">{shipment.co2SavedKg} kg</dd>
              </div>
            </dl>

            <a href="tel:+919346928139" className="dispatch-chip">
              <IconPhone size={14} />
              <span>Dispatch desk · 93469 28139</span>
            </a>
          </section>

          <section className="portal-card">
            <h2 className="portal-card__title">Proof of delivery</h2>
            {shipment.podUrl ? (
              <div className="pod-preview">
                <img
                  src={shipment.podUrl}
                  alt={`Proof of delivery for ${shipment.refCode}`}
                  className="pod-preview__img"
                />
                <a
                  href={shipment.podUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="pod-preview__link"
                >
                  Open full photo
                </a>
              </div>
            ) : (
              <div className="pod-placeholder">
                <IconUpload size={18} />
                <span>Available after delivery</span>
              </div>
            )}
          </section>
        </div>
      </div>
    </PortalShell>
  );
}
