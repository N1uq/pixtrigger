import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { LandingPage } from './components/LandingPage';
import { Auth } from './components/Auth';
import { AdvancedDashboard } from './components/AdvancedDashboard';
import { CheckoutEditor } from './components/CheckoutEditor';
import { CheckoutPage } from './components/CheckoutPage';
import { PricingPage } from './components/PricingPage';
import { GatewayManager } from './components/GatewayManager';
import { Analytics } from './components/Analytics';
import { PushinPayDocs } from './components/PushinPayDocs';

function AppContent() {
  const { user, loading } = useAuth();
  const [view, setView] = useState<'landing' | 'auth' | 'dashboard' | 'checkout' | 'pricing' | 'gateways' | 'analytics' | 'docs'>('landing');
  const [showEditor, setShowEditor] = useState(false);
  const [editingCheckout, setEditingCheckout] = useState<any>(null);
  const [checkoutSlug, setCheckoutSlug] = useState<string>('');

  useEffect(() => {
    const path = window.location.pathname;
    if (path.startsWith('/checkout/')) {
      const slug = path.split('/checkout/')[1];
      setCheckoutSlug(slug);
      setView('checkout');
    } else if (path === '/pricing') {
      setView('pricing');
    } else if (user) {
      setView('dashboard');
    } else if (view === 'dashboard') {
      setView('landing');
    }
  }, [user, window.location.pathname]);

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      if (path.startsWith('/checkout/')) {
        const slug = path.split('/checkout/')[1];
        setCheckoutSlug(slug);
        setView('checkout');
      } else if (path === '/auth') {
        setView('auth');
      } else if (path === '/dashboard' && user) {
        setView('dashboard');
      } else if (path === '/pricing') {
        setView('pricing');
      } else {
        setView('landing');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [user]);

  const navigateTo = (newView: 'landing' | 'auth' | 'dashboard' | 'checkout' | 'pricing' | 'gateways' | 'analytics' | 'docs', slug?: string) => {
    if (newView === 'checkout' && slug) {
      window.history.pushState({}, '', `/checkout/${slug}`);
      setCheckoutSlug(slug);
    } else if (newView === 'auth') {
      window.history.pushState({}, '', '/auth');
    } else if (newView === 'dashboard') {
      window.history.pushState({}, '', '/dashboard');
    } else if (newView === 'pricing') {
      window.history.pushState({}, '', '/pricing');
    } else if (newView === 'gateways') {
      window.history.pushState({}, '', '/gateways');
    } else if (newView === 'analytics') {
      window.history.pushState({}, '', '/analytics');
    } else if (newView === 'docs') {
      window.history.pushState({}, '', '/docs');
    } else {
      window.history.pushState({}, '', '/');
    }
    setView(newView);
  };

  const handleCreateCheckout = () => {
    setEditingCheckout(null);
    setShowEditor(true);
  };

  const handleEditCheckout = (checkout: any) => {
    setEditingCheckout(checkout);
    setShowEditor(true);
  };

  const handleCloseEditor = () => {
    setShowEditor(false);
    setEditingCheckout(null);
  };

  const handleSaveCheckout = () => {
    setShowEditor(false);
    setEditingCheckout(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Carregando...</p>
        </div>
      </div>
    );
  }

  if (view === 'checkout') {
    return <CheckoutPage slug={checkoutSlug} />;
  }

  if (view === 'pricing') {
    return <PricingPage onBack={() => navigateTo('landing')} />;
  }

  if (!user && view === 'auth') {
    return <Auth />;
  }

  if (!user) {
    return <LandingPage
      onGetStarted={() => navigateTo('auth')}
      onViewPricing={() => navigateTo('pricing')}
    />;
  }

  if (view === 'gateways') {
    return <GatewayManager onBack={() => navigateTo('dashboard')} />;
  }

  if (view === 'analytics') {
    return <Analytics onBack={() => navigateTo('dashboard')} />;
  }

  if (view === 'docs') {
    return <PushinPayDocs onBack={() => navigateTo('dashboard')} />;
  }

  return (
    <>
      <AdvancedDashboard
        onCreateCheckout={handleCreateCheckout}
        onEditCheckout={handleEditCheckout}
        onViewAnalytics={() => navigateTo('analytics')}
        onManageGateways={() => navigateTo('gateways')}
      />
      {showEditor && (
        <CheckoutEditor
          checkout={editingCheckout}
          onClose={handleCloseEditor}
          onSave={handleSaveCheckout}
        />
      )}
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}
