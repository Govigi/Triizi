import { type ChangeEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { IconArrowRight, IconUpload } from '../components/PortalIcons';
import { PortalShell } from '../components/PortalShell';
import {
  apiFetch,
  formatIndianPhone,
  formatShortHub,
  getStageMeta,
  type InquiryRecord,
  type Shipment,
} from '../lib/api';

type OpsTab = 'loads' | 'inquiries';
const MAX_POD_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

export function OpsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab: OpsTab = searchParams.get('tab') === 'inquiries' ? 'inquiries' : 'loads';

  const [tab, setTab] = useState<OpsTab>(initialTab);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [showDelivered, setShowDelivered] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const [uploadTargetId, setUploadTargetId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [shipRes, inqRes] = await Promise.all([
        apiFetch<{ success?: boolean; shipments?: Shipment[]; message?: string }>('/admin/shipments'),
        apiFetch<{ success?: boolean; inquiries?: InquiryRecord[]; message?: string }>(
          '/admin/inquiries',
        ),
      ]);
      if (shipRes.ok) setShipments(shipRes.data.shipments ?? []);
      if (inqRes.ok) setInquiries(inqRes.data.inquiries ?? []);
      if (!shipRes.ok) {
        setToast({ tone: 'error', text: shipRes.data.message || 'Could not load ops queue.' });
      }
    } catch {
      setToast({ tone: 'error', text: 'Unable to reach the Triizi API.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const switchTab = (next: OpsTab) => {
    setTab(next);
    setSearchParams(next === 'inquiries' ? { tab: 'inquiries' } : {}, { replace: true });
  };

  const handleAdvanceStage = async (shipment: Shipment) => {
    const meta = getStageMeta(shipment.stage);
    if (!meta.nextStage) return;

    setBusyId(shipment.id);
    setToast(null);
    try {
      const { ok, data } = await apiFetch<{
        success?: boolean;
        shipment?: Shipment;
        message?: string;
      }>(`/admin/shipments/${shipment.id}/stage`, {
        method: 'PATCH',
        body: { stage: meta.nextStage },
      });

      if (!ok || !data.shipment) {
        setToast({ tone: 'error', text: data.message || 'Failed to update stage.' });
        return;
      }

      const updated = data.shipment;
      setShipments((prev) =>
        prev.map((row) => (row.id === shipment.id ? { ...row, ...updated } : row)),
      );
      setToast({
        tone: 'ok',
        text: `${shipment.refCode} moved to ${getStageMeta(meta.nextStage).label}.`,
      });
    } catch {
      setToast({ tone: 'error', text: 'Unable to reach the Triizi API.' });
    } finally {
      setBusyId(null);
    }
  };

  const triggerPodPicker = (shipmentId: string) => {
    setUploadTargetId(shipmentId);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handlePodFileSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetId = uploadTargetId;
    if (!file || !targetId) return;

    if (!ALLOWED_MIME.has(file.type)) {
      setToast({ tone: 'error', text: 'POD photo must be JPEG, PNG, or WebP.' });
      return;
    }
    if (file.size > MAX_POD_BYTES) {
      setToast({ tone: 'error', text: 'POD photo must be 5 MB or smaller.' });
      return;
    }

    const shipment = shipments.find((s) => s.id === targetId);
    if (!shipment) return;

    setBusyId(targetId);
    setToast(null);
    try {
      const presign = await apiFetch<{
        success?: boolean;
        uploadUrl?: string;
        publicUrl?: string;
        message?: string;
      }>(`/admin/shipments/${targetId}/pod-upload-url`, {
        method: 'POST',
        body: { contentType: file.type, sizeBytes: file.size },
      });

      if (!presign.ok || !presign.data.uploadUrl || !presign.data.publicUrl) {
        setToast({
          tone: 'error',
          text:
            presign.data.message ||
            'Cloudflare R2 upload URL could not be generated. Check R2_* env vars.',
        });
        return;
      }

      const uploadRes = await fetch(presign.data.uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': file.type },
        body: file,
      });

      if (!uploadRes.ok) {
        setToast({
          tone: 'error',
          text: 'Direct R2 upload failed. Verify bucket CORS allows PUT from this origin.',
        });
        return;
      }

      const patch = await apiFetch<{
        success?: boolean;
        shipment?: Shipment;
        message?: string;
      }>(`/admin/shipments/${targetId}/stage`, {
        method: 'PATCH',
        body: {
          stage: shipment.stage,
          podUrl: presign.data.publicUrl,
          note: 'Proof of delivery photo uploaded.',
        },
      });

      if (!patch.ok || !patch.data.shipment) {
        setToast({ tone: 'error', text: patch.data.message || 'Uploaded POD but failed to attach.' });
        return;
      }

      setShipments((prev) =>
        prev.map((row) => (row.id === targetId ? { ...row, ...patch.data.shipment } : row)),
      );
      setToast({ tone: 'ok', text: `POD attached to ${shipment.refCode}.` });
    } catch {
      setToast({ tone: 'error', text: 'POD upload failed. Please try again.' });
    } finally {
      setBusyId(null);
      setUploadTargetId(null);
    }
  };

  const activeLoads = shipments.filter((s) => s.stage !== 'deliver');
  const queueRows = showDelivered ? shipments : activeLoads;
  const newInquiryCount = inquiries.filter((i) => i.status === 'new').length;

  return (
    <PortalShell
      isOps
      navItems={[
        {
          key: 'loads',
          label: 'Active loads',
          icon: 'truck',
          active: tab === 'loads',
          onClick: () => switchTab('loads'),
        },
        {
          key: 'inquiries',
          label: 'Inquiries',
          icon: 'inbox',
          active: tab === 'inquiries',
          onClick: () => switchTab('inquiries'),
        },
      ]}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-hidden="true"
        onChange={(e) => {
          void handlePodFileSelected(e);
        }}
      />

      {tab === 'loads' ? (
        <>
          <div className="portal-header">
            <div className="portal-header__copy">
              <h1 className="portal-title">Active loads</h1>
              <p className="portal-subtitle">
                Advance corridor milestones and attach signed delivery proof.
              </p>
            </div>

            <div className="ops-header-right">
              <span className="status-pill status-pill--red">
                <span className="status-pill__dot" />
                <span>{activeLoads.length} requiring updates</span>
              </span>
            </div>
          </div>

          {toast && (
            <p
              className={`portal-alert ${
                toast.tone === 'error' ? 'portal-alert--error' : 'portal-alert--ok'
              }`}
              role="status"
            >
              {toast.text}
            </p>
          )}

          <div className="ops-grid">
            <section className="ops-queue-col">
              <div className="ops-queue-card">
                {loading ? (
                  <div className="ops-row">
                    <p className="portal-subtitle">Loading dispatch queue…</p>
                  </div>
                ) : queueRows.length === 0 ? (
                  <div className="ops-row">
                    <p className="portal-subtitle">All loads are delivered.</p>
                  </div>
                ) : (
                  queueRows.map((s) => {
                    const meta = getStageMeta(s.stage);
                    const isBusy = busyId === s.id;
                    const isFinal = s.stage === 'deliver';
                    const etaShort = isFinal
                      ? s.podUrl
                        ? 'POD ready'
                        : 'Delivered'
                      : s.etaText.replace(/^Awaiting dispatch$/i, 'Scheduled');

                    return (
                      <div key={s.id} className="ops-row">
                        <div className="ops-row__info">
                          <div className="ops-row__title">
                            <Link to={`/shipments/${s.id}`} className="ops-row__ref">
                              {s.refCode}
                            </Link>
                            <span className={`status-pill status-pill--${meta.tone}`}>
                              <span className="status-pill__dot" />
                              <span>{meta.label}</span>
                            </span>
                          </div>
                          <span className="ops-row__sub">
                            {s.clientCompany || formatIndianPhone(s.clientPhone || '')} ·{' '}
                            {formatShortHub(s.origin)} → {formatShortHub(s.destination)}
                          </span>
                        </div>

                        <div className="ops-row__actions">
                          <span className="ops-row__eta">{etaShort}</span>

                          <button
                            type="button"
                            className="ops-pod-btn"
                            disabled={isBusy}
                            onClick={() => triggerPodPicker(s.id)}
                          >
                            <IconUpload size={14} />
                            <span>{s.podUrl ? 'Replace' : 'POD'}</span>
                          </button>

                          {!isFinal && meta.nextActionLabel && (
                            <button
                              type="button"
                              className={`ops-advance-btn ${
                                s.stage === 'transit' ? 'ops-advance-btn--red' : ''
                              }`}
                              disabled={isBusy}
                              onClick={() => {
                                void handleAdvanceStage(s);
                              }}
                            >
                              <span>{isBusy ? 'Saving…' : meta.nextActionLabel}</span>
                              {!isBusy && <IconArrowRight size={14} />}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <button
                type="button"
                className="ops-toggle-delivered"
                onClick={() => setShowDelivered((prev) => !prev)}
              >
                {showDelivered ? 'Hide delivered loads' : 'Show delivered loads'}
              </button>
            </section>

            <aside className="portal-card ops-inquiries-aside">
              <div className="ops-inquiries-aside__head">
                <h2 className="portal-card__title">New inquiries</h2>
                <span className="status-pill status-pill--green">{newInquiryCount} new</span>
              </div>

              {inquiries.length === 0 ? (
                <p className="portal-subtitle">No OTP-verified inquiries yet.</p>
              ) : (
                <div className="inquiry-mini-list">
                  {inquiries.slice(0, 5).map((inq) => (
                    <div key={inq.id} className="inquiry-mini">
                      <span className="inquiry-mini__company">{inq.company}</span>
                      <span className="inquiry-mini__route">{inq.routes}</span>
                      <a href={`tel:+${inq.phone}`} className="inquiry-mini__phone">
                        {formatIndianPhone(inq.phone)}
                      </a>
                    </div>
                  ))}
                </div>
              )}

              {inquiries.length > 0 && (
                <button
                  type="button"
                  className="login-link-red"
                  onClick={() => switchTab('inquiries')}
                >
                  View all inquiries
                </button>
              )}
            </aside>
          </div>
        </>
      ) : (
        <>
          <div className="portal-header">
            <div className="portal-header__copy">
              <h1 className="portal-title">Verified inquiries</h1>
              <p className="portal-subtitle">
                OTP-verified partnership leads submitted from triizi.in.
              </p>
            </div>
            <span className="status-pill status-pill--green">{inquiries.length} total</span>
          </div>

          {inquiries.length === 0 ? (
            <div className="portal-empty">
              <p className="portal-empty__title">No verified inquiries yet</p>
              <p className="portal-empty__desc">
                Leads verified on the landing page contact form appear here automatically.
              </p>
            </div>
          ) : (
            <div className="ops-queue-card">
              {inquiries.map((inq) => (
                <div key={inq.id} className="ops-row">
                  <div className="ops-row__info">
                    <div className="ops-row__title">
                      <span className="ops-row__ref">{inq.company}</span>
                      <span className="status-pill status-pill--green">{inq.status}</span>
                    </div>
                    <span className="ops-row__sub">{inq.routes}</span>
                  </div>
                  <div className="ops-row__actions">
                    <a href={`mailto:${inq.email}`} className="ops-row__eta">
                      {inq.email}
                    </a>
                    <a href={`tel:+${inq.phone}`} className="ops-pod-btn">
                      {formatIndianPhone(inq.phone)}
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </PortalShell>
  );
}
