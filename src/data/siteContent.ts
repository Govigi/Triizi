import hero3wTransparent from '../assets/cargo-3w-hero.png';
import cargoVanImg from '../assets/cargo-van-3d.jpg';
import boxTruckImg from '../assets/box-truck-3d.jpg';

export interface RouteStopItem {
  id: string;
  kind: 'pickup' | 'load' | 'dispatch' | 'transit' | 'deliver';
  num: string;
  title: string;
  desc: string;
  crest: boolean;
}

export interface ServiceItem {
  num: string;
  title: string;
  desc: string;
}

export interface FleetItem {
  tabLabel: string;
  title: string;
  cargoClass: string;
  bestFor: string;
  image: string;
  alt: string;
  transparent: boolean;
}

export const NAV_LINKS = [
  { href: '#how-it-works', label: 'How it works' },
  { href: '#services', label: 'Services' },
  { href: '#fleet', label: 'Fleet' },
] as const;

export const HERO_CONTENT = {
  eyebrow: 'Managed 2PL Electric Logistics · India',
  headlineLine1: 'Electric logistics,',
  headlineLine2: 'end to end.',
  lead: 'Second-party electric freight handling pickup, dispatch, transit, and delivery — we run the routes, you focus on your business.',
  primaryCta: 'Partner with us',
  secondaryCta: 'Explore the route',
  heroImage: hero3wTransparent,
  heroImageAlt: 'Triizi Energy matte 3D electric cargo three-wheeler',
} as const;

export const ROUTE_STOPS: RouteStopItem[] = [
  {
    id: 'stop-01',
    kind: 'pickup',
    num: '01',
    title: 'Pickup',
    desc: 'Scheduled pickup directly from your warehouse dock or hub.',
    crest: true,
  },
  {
    id: 'stop-02',
    kind: 'load',
    num: '02',
    title: 'Load',
    desc: 'Manifest check, safe handling, and load consolidation.',
    crest: false,
  },
  {
    id: 'stop-03',
    kind: 'dispatch',
    num: '03',
    title: 'Dispatch',
    desc: 'Route locked and live corridor dispatch confirmed.',
    crest: true,
  },
  {
    id: 'stop-04',
    kind: 'transit',
    num: '04',
    title: 'Transit',
    desc: 'Triizi-operated electric transit with live corridor ETA.',
    crest: false,
  },
  {
    id: 'stop-05',
    kind: 'deliver',
    num: '05',
    title: 'Deliver',
    desc: 'Verified proof of delivery and per-trip CO₂ reporting.',
    crest: true,
  },
];

export const SERVICES: ServiceItem[] = [
  {
    num: '01',
    title: 'Contract 2PL Transport',
    desc: 'Scheduled electric freight moving your goods under SLA — we manage vehicles, drivers, and every trip.',
  },
  {
    num: '02',
    title: 'Managed Route Operations',
    desc: 'Recurring city and regional lanes allocated to your freight volume — operated exclusively by Triizi teams.',
  },
  {
    num: '03',
    title: 'Charging & Turnaround Ops',
    desc: 'In-house fast-charging scheduling built around dispatch windows to eliminate range downtime.',
  },
  {
    num: '04',
    title: 'Dispatch & Route Planning',
    desc: 'Range-aware trip planning balancing cargo load, traffic, stops, and real-time shipment visibility.',
  },
];

export const FLEET_CLASSES: FleetItem[] = [
  {
    tabLabel: 'Last-Mile 3W',
    title: 'Last-Mile Cargo 3W',
    cargoClass: 'Up to 500 kg*',
    bestFor: 'Hyperlocal & Parcels',
    image: hero3wTransparent,
    alt: 'Triizi Energy 3D electric cargo three-wheeler',
    transparent: true,
  },
  {
    tabLabel: 'City Mini-Truck / Van',
    title: 'City Cargo Mini-Truck / Van',
    cargoClass: 'Up to 1.5 T*',
    bestFor: 'Retail & Multi-Stop',
    image: cargoVanImg,
    alt: 'Triizi Energy 3D electric city cargo van',
    transparent: false,
  },
  {
    tabLabel: 'Mid-Mile Heavy EV',
    title: 'Mid-Mile & Heavy EV Truck',
    cargoClass: '3.5 – 25+ T*',
    bestFor: 'Hub & Industrial',
    image: boxTruckImg,
    alt: 'Triizi Energy 3D mid-mile electric box truck',
    transparent: false,
  },
];

export const FOOTER_CONTENT = {
  tagline: '2PL electric logistics  ·  End to end',
  email: 'operations@triizienergy.com',
  location: '[CITY], India',
  copyright: '© 2026 Triizi Energy',
} as const;
