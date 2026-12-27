import { useEffect, useRef, useState } from 'react';

interface Point {
  x: number;
  y: number;
}

interface MeasuredNode extends Point {
  id: string;
  surface: 'dark' | 'light';
}

interface SplineGeometry {
  width: number;
  height: number;
  path: string;
  nodes: MeasuredNode[];
}

/**
 * Desktop-only (>= 1024px) route spline:
 * Starts below Hero CTA buttons, passes smoothly under the truck wheels,
 * curves smoothly into Stop 01 (Pickup) without swinging to page edges or doubling back,
 * waves through the 5 stops, and ends cleanly at Stop 05 (Deliver).
 */
function buildHeroToDeliverPath(
  heroStart: Point,
  heroTruckRect: { left: number; top: number; width: number; height: number },
  howTop: number,
  stops: Point[],
): string {
  const p = (x: number, y: number) => `${Math.round(x)} ${Math.round(y)}`;
  const d: string[] = [`M ${p(heroStart.x, heroStart.y)}`];

  const underFrontX = heroTruckRect.left + heroTruckRect.width * 0.14;
  const underFrontY = heroTruckRect.top + heroTruckRect.height * 0.96 + 16;
  const underRearX = heroTruckRect.left + heroTruckRect.width * 0.62;
  const underRearY = heroTruckRect.top + heroTruckRect.height * 0.92 + 24;
  const first = stops[0];

  // Sweep below Hero buttons -> under front/rear wheels -> smooth S-curve inside left content margin into Pickup
  d.push(
    `C ${p(heroStart.x + 150, heroStart.y)} ${p(underFrontX - 180, underFrontY + 12)} ${p(underFrontX, underFrontY)}`,
  );
  d.push(
    `C ${p(underFrontX + 160, underFrontY - 8)} ${p(underRearX - 80, underRearY - 24)} ${p(underRearX, underRearY)}`,
  );
  const entryX = Math.max(72, heroStart.x - 24);
  const seamY = howTop + 40;
  d.push(
    `C ${p(underRearX + 60, underRearY + 32)} ${p(underRearX + 20, seamY - 12)} ${p(underRearX - 160, seamY)}`,
  );
  d.push(
    `C ${p(first.x + 60, seamY + 12)} ${p(entryX - 24, seamY + 18)} ${p(entryX, seamY + 115)}`,
  );
  d.push(`C ${p(entryX + 14, first.y)} ${p(entryX + 64, first.y)} ${p(first.x, first.y)}`);

  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    const midX = (a.x + b.x) / 2;
    d.push(`C ${p(midX, a.y)} ${p(midX, b.y)} ${p(b.x, b.y)}`);
  }

  return d.join(' ');
}

export function RouteSplineOverlay({
  containerRef,
}: {
  containerRef: React.RefObject<HTMLDivElement | null>;
}) {
  const layerRef = useRef<HTMLDivElement>(null);
  const activePathRef = useRef<SVGPathElement>(null);
  const travelerRef = useRef<HTMLSpanElement>(null);

  const [geom, setGeom] = useState<SplineGeometry>({
    width: 1440,
    height: 0,
    path: '',
    nodes: [],
  });

  useEffect(() => {
    const root = containerRef.current;
    const layer = layerRef.current;
    if (!root || !layer) return;

    const measure = () => {
      const width = Math.max(1, Math.round(layer.clientWidth));
      // Tablet & Mobile (< 1024px) render a clean CSS vertical rail inside the 5 stops only
      if (window.innerWidth < 1024) {
        setGeom((prev) => (prev.path === '' ? prev : { width, height: 0, path: '', nodes: [] }));
        return;
      }

      const layerRect = layer.getBoundingClientRect();
      const height = Math.max(1, Math.round(root.scrollHeight));

      const heroCtaEl = root.querySelector<HTMLElement>('[data-route-hero-cta]');
      const heroTruckEl = root.querySelector<HTMLElement>('[data-route-hero-truck]');
      const howEl = root.querySelector<HTMLElement>('[data-route-section="how"]');
      const stopEls = root.querySelectorAll<HTMLElement>('[data-route-stop-obj]');

      if (!heroCtaEl || !heroTruckEl || !howEl || stopEls.length === 0) return;

      const ctaRect = heroCtaEl.getBoundingClientRect();
      const heroStart: MeasuredNode = {
        id: 'hero-start',
        x: Math.round(ctaRect.left - layerRect.left),
        y: Math.round(ctaRect.bottom - layerRect.top + 36),
        surface: 'dark',
      };

      const truckRect = heroTruckEl.getBoundingClientRect();
      const heroTruckBox = {
        left: Math.round(truckRect.left - layerRect.left),
        top: Math.round(truckRect.top - layerRect.top),
        width: Math.round(truckRect.width),
        height: Math.round(truckRect.height),
      };

      const howTop = Math.round(howEl.getBoundingClientRect().top - layerRect.top);

      const stopNodes: MeasuredNode[] = [];
      stopEls.forEach((el) => {
        const r = el.getBoundingClientRect();
        stopNodes.push({
          id: el.getAttribute('data-route-stop-obj') ?? `stop-${stopNodes.length}`,
          x: Math.round(r.left - layerRect.left + r.width / 2),
          y: Math.round(r.top - layerRect.top + r.height / 2),
          surface: 'light',
        });
      });

      const path = buildHeroToDeliverPath(heroStart, heroTruckBox, howTop, stopNodes);

      setGeom({
        width,
        height,
        path,
        nodes: [heroStart, ...stopNodes],
      });
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    window.addEventListener('resize', measure);
    if (document.fonts?.ready) {
      void document.fonts.ready.then(measure);
    }

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [containerRef]);

  useEffect(() => {
    const pathEl = activePathRef.current;
    const travelerEl = travelerRef.current;
    const layer = layerRef.current;
    if (!pathEl || !travelerEl || !layer || !geom.path || geom.nodes.length < 2) return;

    const totalLen = pathEl.getTotalLength();
    if (!Number.isFinite(totalLen) || totalLen <= 0) return;

    const SAMPLE_COUNT = 240;
    const samples: Array<{ len: number; y: number }> = [];
    let maxSeenY = -Infinity;
    for (let i = 0; i <= SAMPLE_COUNT; i++) {
      const len = (i / SAMPLE_COUNT) * totalLen;
      const rawY = pathEl.getPointAtLength(len).y;
      maxSeenY = Math.max(maxSeenY, rawY);
      samples.push({ len, y: maxSeenY });
    }

    const startY = samples[0].y;
    const endY = samples[samples.length - 1].y;

    const lengthAtViewportY = (targetY: number): number => {
      if (targetY <= startY) return 0;
      if (targetY >= endY) return totalLen;
      let lo = 0;
      let hi = samples.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (samples[mid].y < targetY) lo = mid + 1;
        else hi = mid;
      }
      const b = samples[lo];
      const a = samples[Math.max(0, lo - 1)];
      const dy = Math.max(0.001, b.y - a.y);
      const t = Math.min(1, Math.max(0, (targetY - a.y) / dy));
      return a.len + t * (b.len - a.len);
    };

    pathEl.style.strokeDasharray = `${totalLen}`;

    let rafId = 0;
    const updatePosition = () => {
      rafId = 0;
      const viewportFocusY = window.scrollY + window.innerHeight * 0.48;
      const activeLen = lengthAtViewportY(viewportFocusY);

      pathEl.style.strokeDashoffset = `${totalLen - activeLen}`;

      const pt = pathEl.getPointAtLength(activeLen);
      travelerEl.style.transform = `translate3d(${pt.x}px, ${pt.y}px, 0) translate(-50%, -50%)`;

      const nodeEls = layer.querySelectorAll<HTMLElement>('[data-node-y]');
      nodeEls.forEach((nodeEl) => {
        const nodeY = Number(nodeEl.getAttribute('data-node-y') ?? '0');
        nodeEl.classList.toggle('route-node--passed', pt.y >= nodeY - 6);
      });
    };

    const scheduleUpdate = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(updatePosition);
      }
    };

    updatePosition();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);

    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, [geom]);

  return (
    <div ref={layerRef} className="spline-layer" aria-hidden="true">
      {geom.path && (
        <>
          <svg
            className="spline-layer__svg"
            viewBox={`0 0 ${geom.width} ${geom.height}`}
            preserveAspectRatio="none"
          >
            <path className="spline-layer__track" d={geom.path} />
            <path ref={activePathRef} className="spline-layer__path" d={geom.path} />
          </svg>

          {geom.nodes.map((node) => (
            <span
              key={node.id}
              data-node-y={node.y}
              className={`route-node route-node--${node.surface}`}
              style={{ left: `${node.x}px`, top: `${node.y}px` }}
            >
              <span className="route-node__core" />
            </span>
          ))}

          <span ref={travelerRef} className="route-traveler">
            <span className="route-traveler__pulse" />
            <span className="route-traveler__dot" />
          </span>
        </>
      )}
    </div>
  );
}
