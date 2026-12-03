import React, { useState, useEffect } from 'react';
import { useAuth } from './core/context/AuthContext';
import { Header } from './core/ui/Header';
import { Footer } from './core/ui/Footer';
import { DesktopView } from './portal/DesktopView';
import { PinAuthOverlay } from './portal/PinAuthOverlay';
import { AppsGrid } from './portal/AppsGrid';
import { APP_REGISTRY, type AppRegistryItem } from './core/types/auth';

// App Modules
import { App1Merch } from './apps/app1-Merch';
import { App2Picker } from './apps/app2-Picker';
import { App3Driver } from './apps/app3-Driver';
import { App4StockFlow } from './apps/app4-StockFlow';
import { App5Tiktok } from './apps/app5-Tiktok';
import { App6Overtime } from './apps/app6-Overtime';

export const App: React.FC = () => {
  const [isDesktop, setIsDesktop] = useState(window.innerWidth > 600);
  const [activeApp, setActiveApp] = useState<AppRegistryItem | null>(() => {
    try {
      const saved = sessionStorage.getItem('ib_active_app_code');
      if (saved) {
        return APP_REGISTRY.find((a) => a.moduleCode === saved) || null;
      }
    } catch {}
    return null;
  });
  const { isAuthenticated, isLoading, refreshAuth } = useAuth();

  useEffect(() => {
    const handleResize = () => {
      setIsDesktop(window.innerWidth > 600);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Sync activeApp with sessionStorage
  useEffect(() => {
    if (activeApp) {
      sessionStorage.setItem('ib_active_app_code', activeApp.moduleCode);
    } else {
      sessionStorage.removeItem('ib_active_app_code');
    }
  }, [activeApp]);

  // Ensure activeApp resets to null whenever user logs out
  useEffect(() => {
    if (!isAuthenticated) {
      setActiveApp(null);
      sessionStorage.removeItem('ib_active_app_code');
    }
  }, [isAuthenticated]);

  // Show desktop QR diversion card when viewed on desktop browsers
  if (isDesktop) {
    return <DesktopView />;
  }

  // Loading indicator for fast local storage check
  if (isLoading) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-[#F8FAFC]">
        <div className="w-8 h-8 rounded-full border-2 border-slate-300 border-t-blue-600 animate-spin" />
      </div>
    );
  }

  // If not logged in, show 4-digit PIN Gate
  if (!isAuthenticated) {
    return <PinAuthOverlay />;
  }

  // If an app module is selected, route to that module
  if (activeApp) {
    switch (activeApp.moduleCode) {
      case 'app1-Merch':
        return <App1Merch onBack={() => setActiveApp(null)} />;
      case 'app2-Picker':
        return <App2Picker onBack={() => setActiveApp(null)} />;
      case 'app3-Driver':
        return <App3Driver onBack={() => setActiveApp(null)} />;
      case 'app4-StockFlow':
        return <App4StockFlow onBack={() => setActiveApp(null)} />;
      case 'app5-Tiktok':
        return <App5Tiktok onBack={() => setActiveApp(null)} />;
      case 'app6-Overtime':
        return <App6Overtime onBack={() => setActiveApp(null)} />;
      default:
        return (
          <div className="flex flex-col h-full w-full bg-[#F8FAFC]">
            <Header title={activeApp.label} showBack onBack={() => setActiveApp(null)} />
            <main className="flex-1 p-6 flex flex-col items-center justify-center text-center">
              <h2 className="text-lg font-bold text-slate-900 mb-1">{activeApp.label}</h2>
              <p className="text-xs text-slate-500">Coming soon in next update.</p>
            </main>
          </div>
        );
    }
  }

  // Main Mobile Apps Hub (Home)
  return (
    <div className="flex flex-col h-full w-full bg-[#F8FAFC] select-none">
      <Header title="HSG Global Apps" onRefresh={refreshAuth} />

      <main className="flex-1 flex flex-col p-7 max-w-[480px] w-full mx-auto overflow-y-auto">
        <AppsGrid onSelectApp={(app) => setActiveApp(app)} />
      </main>

      <Footer />
    </div>
  );
};
