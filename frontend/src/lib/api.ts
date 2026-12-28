export type ClientRole = 'client' | 'ops';
export type ShipmentStage = 'pickup' | 'load' | 'dispatch' | 'transit' | 'deliver';

export interface AuthUser {
  id: string;
  phone: string;
  company: string | null;
  email: string | null;
  role: ClientRole;
  status: 'active' | 'disabled';
}

export interface Shipment {
  id: string;
  refCode: string;
  clientId: string;
  clientPhone?: string | null;
  clientCompany?: string | null;
  origin: string;
  destination: string;
  cargoType: string;
  vehicleClass: string;
  weightKg: number;
  pickupWindow: string;
  stage: ShipmentStage;
  etaText: string;
  distanceKm: number;
  co2SavedKg: string;
  podUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ShipmentEvent {
  id: string;
  shipmentId: string;
  stage: ShipmentStage;
  note: string;
  createdAt: string;
}

export interface InquiryRecord {
  id: string;
  company: string;
  email: string;
  phone: string;
  routes: string;
  status: 'new' | 'contacted' | 'closed';
  phoneVerified: boolean;
  verifiedAt: string;
  createdAt: string;
}

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL?.trim() || 'http://localhost:4000'
).replace(/\/+$/, '');

// ponytail: Bearer JWT in localStorage for cross-origin Vercel <-> Render POC; upgrade to HttpOnly cookie on *.triizi.in
const TOKEN_KEY = 'triizi_auth_token';
const USER_KEY = 'triizi_auth_user';

export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getStoredUser(): AuthUser | null {
  try {
    const raw = window.localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function saveAuthSession(token: string, user: AuthUser): void {
  try {
    window.localStorage.setItem(TOKEN_KEY, token);
    window.localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // ignore storage errors in restricted browsing modes
  }
}

export function clearAuthSession(): void {
  try {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(USER_KEY);
  } catch {
    // ignore storage errors
  }
}

export function normalizeIndianPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (/^[6-9]\d{9}$/.test(digits)) return `91${digits}`;
  if (/^0[6-9]\d{9}$/.test(digits)) return `91${digits.slice(1)}`;
  if (/^91[6-9]\d{9}$/.test(digits)) return digits;
  return null;
}

export function formatIndianPhone(normalized: string): string {
  const local = normalized.startsWith('91') ? normalized.slice(2) : normalized;
  if (local.length === 10) return `+91 ${local.slice(0, 5)} ${local.slice(5)}`;
  return normalized.startsWith('+') ? normalized : `+${normalized}`;
}

export function estimateCo2SavedKg(distanceKm: number, weightKg: number): number {
  const tonnes = Math.max(0.25, Math.max(0, weightKg) / 1000);
  return Math.max(0, distanceKm) * tonnes * 0.082;
}

export const STAGE_ORDER: ShipmentStage[] = ['pickup', 'load', 'dispatch', 'transit', 'deliver'];

export function getStageMeta(stage: ShipmentStage): {
  label: string;
  shortLabel: string;
  step: number;
  tone: 'neutral' | 'amber' | 'red' | 'green';
  nextStage: ShipmentStage | null;
  nextActionLabel: string | null;
} {
  switch (stage) {
    case 'pickup':
      return {
        label: 'Scheduled',
        shortLabel: 'Pickup',
        step: 1,
        tone: 'neutral',
        nextStage: 'load',
        nextActionLabel: 'Mark loaded',
      };
    case 'load':
      return {
        label: 'Loading',
        shortLabel: 'Load',
        step: 2,
        tone: 'amber',
        nextStage: 'dispatch',
        nextActionLabel: 'Dispatch now',
      };
    case 'dispatch':
      return {
        label: 'Dispatched',
        shortLabel: 'Dispatch',
        step: 3,
        tone: 'amber',
        nextStage: 'transit',
        nextActionLabel: 'Start transit',
      };
    case 'transit':
      return {
        label: 'In transit',
        shortLabel: 'Transit',
        step: 4,
        tone: 'red',
        nextStage: 'deliver',
        nextActionLabel: 'Mark delivered',
      };
    case 'deliver':
      return {
        label: 'Delivered',
        shortLabel: 'Deliver',
        step: 5,
        tone: 'green',
        nextStage: null,
        nextActionLabel: null,
      };
  }
}

export function formatShortHub(full: string): string {
  return full.split(',')[0]?.trim() || full;
}

export function formatTimeShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 0) return 'Just now';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Updated just now';
  if (mins < 60) return `Updated ${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Updated ${hrs}h ago`;
  return `Updated ${Math.floor(hrs / 24)}d ago`;
}

export async function postJson<T extends { success?: boolean; message?: string }>(
  path: string,
  payload: Record<string, unknown>,
  token?: string | null,
): Promise<{ ok: boolean; status: number; data: T }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const data = (await response.json().catch(() => ({}))) as T;
  return { ok: response.ok && data.success !== false, status: response.status, data };
}

export async function apiFetch<T extends { success?: boolean; message?: string }>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH';
    body?: Record<string, unknown>;
    token?: string | null;
  } = {},
): Promise<{ ok: boolean; status: number; data: T }> {
  const headers: Record<string, string> = {};
  if (options.body) headers['Content-Type'] = 'application/json';
  const authToken = options.token ?? getStoredToken();
  if (authToken) headers.Authorization = `Bearer ${authToken}`;

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = (await response.json().catch(() => ({}))) as T;
  return { ok: response.ok && data.success !== false, status: response.status, data };
}
