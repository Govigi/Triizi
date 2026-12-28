import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IconCheck,
  IconChevronRight,
  IconLeaf,
  IconPlus,
  IconTruck,
} from '../components/PortalIcons';
import { PortalShell } from '../components/PortalShell';
import {
  apiFetch,
  formatShortHub,
  getStageMeta,
  type Shipment,
  STAGE_ORDER,
} from '../lib/api';
import { useAuth } from '../lib/auth';

type FilterTab = 'all' | 'active' | 'scheduled' | 'delivered';

export function ShipmentsPage() {
  const { user } = useAuth();
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [totalCo2, setTotalCo2] = useState('0');
  const [filter, setFilter] = useState<FilterTab>('all');
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setErrorMessage('');

    void apiFetch<{
      success?: boolean;
      shipments?: Shipment[];
      totalCo2SavedKg?: string;
      message?: string;
    }>('/shipments')
      .then(({ ok, data }) => {
        if (cancelled) return;
        if (!ok) {
          setErrorMessage(data.message || 'Could not load shipments.');
          return;
        }
        setShipments(data.shipments ?? []);
        setTotalCo2(data.totalCo2SavedKg ?? '0');
      })
      .catch(() => {
        if (!cancelled) setErrorMessage('Unable to reach the Triizi API.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const counts = useMemo(() => {
    let inTransit = 0;
    let scheduled = 0;
    let delivered = 0;
    for (const s of shipments) {
      if (s.stage === 'deliver') delivered += 1;
      else if (s.stage === 'pickup') scheduled += 1;
      else inTransit += 1;
    }
    return {
      all: shipments.length,
      activeLoads: inTransit + scheduled,
      inTransit,
      scheduled,
      delivered,
    };
  }, [shipments]);

  const filteredShipments = useMemo(() => {
    if (filter === 'all') return shipments;
    if (filter === 'delivered') return shipments.filter((s) => s.stage === 'deliver');
    if (filter === 'scheduled') return shipments.filter((s) => s.stage === 'pickup');
    return shipments.filter((s) => s.stage === 'load' || s.stage === 'dispatch' || s.stage === 'transit');
  }, [shipments, filter]);

  const roundedCo2 = Math.round(Number(totalCo2 || 0));
  const companySuffix = user?.company ? ` · ${user.company}` : '';

  return (
    <PortalShell
      navItems={[
        { key: 'shipments', label: 'Shipments', to: '/shipments', icon: 'truck', active: true },
        { key: 'book', label: 'Book route', to: '/shipments/new', icon: 'plus', active: false },
      ]}
    >
      <div className="portal-header">
        <div className="portal-header__copy">
          <h1 className="portal-title">Shipments</h1>
          <p className="portal-subtitle">Hyderabad electric freight corridors{companySuffix}</p>
        </div>

        <Link to="/shipments/new" className="portal-btn portal-btn--primary">
          <IconPlus size={15} />
          <span>Book route</span>
        </Link>
      </div>

      <section className="kpi-grid" aria-label="Shipment metrics">
        <article className="kpi-card">
          <div className="kpi-card__copy">
            <span className="kpi-card__label">Active loads</span>
            <span className="kpi-card__value">{counts.activeLoads}</span>
          </div>
          <span className="kpi-card__icon kpi-card__icon--red">
            <IconTruck size={20} />
          </span>
        </article>

        <article className="kpi-card">
          <div className="kpi-card__copy">
            <span className="kpi-card__label">Delivered</span>
            <span className="kpi-card__value">{counts.delivered}</span>
          </div>
          <span className="kpi-card__icon kpi-card__icon--green">
            <IconCheck size={20} />
          </span>
        </article>

        <article className="kpi-card">
          <div className="kpi-card__copy">
            <span className="kpi-card__label">CO₂ avoided</span>
            <span className="kpi-card__value">{roundedCo2} kg</span>
          </div>
          <span className="kpi-card__icon kpi-card__icon--green">
            <IconLeaf size={20} />
          </span>
        </article>
      </section>

      <div className="filter-pills" role="tablist" aria-label="Filter shipments">
        {(
          [
            ['all', `All · ${counts.all}`],
            ['active', `In transit · ${counts.inTransit}`],
            ['scheduled', `Scheduled · ${counts.scheduled}`],
            ['delivered', `Delivered · ${counts.delivered}`],
          ] as Array<[FilterTab, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={filter === key}
            className={`filter-pill ${filter === key ? 'filter-pill--active' : ''}`}
            onClick={() => setFilter(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {errorMessage && (
        <p className="portal-alert portal-alert--error" role="alert">
          {errorMessage}
        </p>
      )}

      {loading ? (
        <div className="shipment-list" aria-busy="true">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="shipment-row shipment-row--skeleton" />
          ))}
        </div>
      ) : filteredShipments.length === 0 ? (
        <div className="portal-empty">
          <p className="portal-empty__title">No shipments in this view</p>
          <p className="portal-empty__desc">
            {filter === 'all'
              ? 'Book your first electric corridor load to track milestones here.'
              : 'Switch filters or book a new route to populate this queue.'}
          </p>
          <Link to="/shipments/new" className="portal-btn portal-btn--primary">
            <IconPlus size={15} />
            <span>Book route</span>
          </Link>
        </div>
      ) : (
        <div className="shipment-list">
          {filteredShipments.map((s) => {
            const meta = getStageMeta(s.stage);
            const isDelivered = s.stage === 'deliver';
            const weightLabel =
              s.weightKg >= 1000
                ? `${(s.weightKg / 1000).toFixed(1).replace(/\.0$/, '')} T`
                : `${s.weightKg} kg`;
            const rightLabel = isDelivered
              ? s.podUrl
                ? 'POD ready'
                : 'Delivered'
              : s.etaText.replace(/^ETA\s+/i, '');

            return (
              <Link key={s.id} to={`/shipments/${s.id}`} className="shipment-row">
                <div className="shipment-row__route">
                  <div className="shipment-row__head">
                    <span className="shipment-row__ref">{s.refCode}</span>
                    <span className="shipment-row__corridor">
                      {formatShortHub(s.origin)} → {formatShortHub(s.destination)}
                    </span>
                  </div>
                  <span className="shipment-row__meta">
                    {s.vehicleClass} · {weightLabel} {s.cargoType}
                  </span>
                </div>

                <div className="shipment-row__progress" aria-label={`Stop ${meta.step} of 5`}>
                  <div className="progress-segments">
                    {STAGE_ORDER.map((stageKey, idx) => (
                      <span
                        key={stageKey}
                        className={`progress-segment ${
                          idx < meta.step
                            ? isDelivered
                              ? 'progress-segment--green'
                              : 'progress-segment--red'
                            : ''
                        }`}
                      />
                    ))}
                  </div>
                  <span className="progress-caption">Stop {meta.step} of 5</span>
                </div>

                <div className="shipment-row__status">
                  <span className={`status-pill status-pill--${meta.tone}`}>
                    <span className="status-pill__dot" />
                    <span>{meta.label}</span>
                  </span>
                </div>

                <div
                  className={`shipment-row__eta ${isDelivered ? 'shipment-row__eta--green' : ''}`}
                >
                  {rightLabel}
                </div>

                <span className="shipment-row__chevron" aria-hidden="true">
                  <IconChevronRight size={18} />
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </PortalShell>
  );
}
