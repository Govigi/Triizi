import { type ReactNode, useRef } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ContactFooterSection } from './components/ContactFooterSection';
import { FleetSection } from './components/FleetSection';
import { HeroSection } from './components/HeroSection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { RouteSplineOverlay } from './components/RouteSplineOverlay';
import { ServicesSection } from './components/ServicesSection';
import { SiteHeader } from './components/SiteHeader';
import { AuthProvider, useAuth } from './lib/auth';
import { LoginPage } from './pages/LoginPage';
import { NewShipmentPage } from './pages/NewShipmentPage';
import { OpsPage } from './pages/OpsPage';
import { ShipmentDetailPage } from './pages/ShipmentDetailPage';
import { ShipmentsPage } from './pages/ShipmentsPage';

function LandingPage() {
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

function RequireAuth({
  children,
  opsOnly = false,
}: {
  children: ReactNode;
  opsOnly?: boolean;
}) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="portal-loading" role="status">
        Loading workspace…
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (opsOnly && user.role !== 'ops') return <Navigate to="/shipments" replace />;
  return <>{children}</>;
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/shipments"
            element={
              <RequireAuth>
                <ShipmentsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/shipments/new"
            element={
              <RequireAuth>
                <NewShipmentPage />
              </RequireAuth>
            }
          />
          <Route
            path="/shipments/:id"
            element={
              <RequireAuth>
                <ShipmentDetailPage />
              </RequireAuth>
            }
          />
          <Route
            path="/ops"
            element={
              <RequireAuth opsOnly>
                <OpsPage />
              </RequireAuth>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
