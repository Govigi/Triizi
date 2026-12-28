import hero3wTransparent from '../assets/cargo-3w-hero.png';
import cargo3wImg from '../assets/cargo-3w-3d.jpg';
import cargoVanImg from '../assets/cargo-van-3d.jpg';
import boxTruckImg from '../assets/box-truck-3d.jpg';
import coldStorageImg from '../assets/cold-storage-3d.jpg';
import liquidTankerImg from '../assets/liquid-tanker-3d.jpg';
import containerTruckImg from '../assets/container-truck-3d.jpg';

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
  num: string;
  title: string;
  cargoClass: string;
  bestFor: string;
  image: string;
  alt: string;
}

export const NAV_LINKS = [
  { href: '#how-it-works', label: 'How it works' },
  { href: '#services', label: 'Services' },
  { href: '#fleet', label: 'Fleet' },
] as const;

export const HERO_CONTENT = {
  eyebrow: 'Managed Electric Logistics · India',
  headlineLine1: 'Electric logistics,',
  headlineLine2: 'end to end.',
  lead: 'Managed electric freight handling pickup, dispatch, transit, and delivery — we run the routes, you focus on your business.',
  primaryCta: 'Partner with us',
  secondaryCta: 'Explore the route',
  heroImage: hero3wTransparent,
  heroImageAlt: 'Triizi matte 3D electric cargo three-wheeler',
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
    title: 'Contract EV Transport',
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
    num: '01',
    title: 'Last-Mile Cargo 3W',
    cargoClass: 'Up to 500 kg*',
    bestFor: 'Hyperlocal & Parcels',
    image: cargo3wImg,
    alt: 'Triizi 3D electric cargo three-wheeler',
  },
  {
    num: '02',
    title: 'City Cargo Mini-Truck / Van',
    cargoClass: 'Up to 1.5 T*',
    bestFor: 'Retail & Multi-Stop',
    image: cargoVanImg,
    alt: 'Triizi 3D electric city cargo van',
  },
  {
    num: '03',
    title: 'Mid-Mile & Heavy EV Truck',
    cargoClass: '3.5 – 25+ T*',
    bestFor: 'Hub & Industrial',
    image: boxTruckImg,
    alt: 'Triizi 3D mid-mile electric box truck',
  },
  {
    num: '04',
    title: 'Cold Storage Reefer EV',
    cargoClass: '1 – 12 T*',
    bestFor: 'Pharma & Perishables',
    image: coldStorageImg,
    alt: 'Triizi 3D electric refrigerated cold-storage truck',
  },
  {
    num: '05',
    title: 'Liquid Container Tanker EV',
    cargoClass: '2 – 18 KL*',
    bestFor: 'Food-Grade & Bulk Liquids',
    image: liquidTankerImg,
    alt: 'Triizi 3D electric liquid tanker truck',
  },
  {
    num: '06',
    title: 'Flatbed & Container EV',
    cargoClass: '10 – 28 T*',
    bestFor: 'Ports, Pallets & Machinery',
    image: containerTruckImg,
    alt: 'Triizi 3D electric flatbed container carrier truck',
  },
];

export const FOOTER_CONTENT = {
  tagline: 'Electric logistics  ·  End to end',
  phone: '9346928139',
  phoneHref: 'tel:+919346928139',
  email: 'contact@triizi.in',
  location: 'Hyderabad, Telangana, India',
  copyright: '© 2026 Triizi',
} as const;
