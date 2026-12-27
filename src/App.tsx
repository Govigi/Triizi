import { useRef } from 'react';
import { SiteHeader } from './components/SiteHeader';
import { HeroSection } from './components/HeroSection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { ServicesSection } from './components/ServicesSection';
import { FleetSection } from './components/FleetSection';
import { ContactFooterSection } from './components/ContactFooterSection';
import { RouteSplineOverlay } from './components/RouteSplineOverlay';

export function App() {
  const canvasRef = useRef<HTMLDivElement>(null);

  return (
    <div ref={canvasRef} className="site-canvas">
      <SiteHeader />
      <RouteSplineOverlay containerRef={canvasRef} />
      <main>
        <HeroSection />
        <HowItWorksSection />
        <ServicesSection />
        <FleetSection />
        <ContactFooterSection />
      </main>
    </div>
  );
}

export default App;
