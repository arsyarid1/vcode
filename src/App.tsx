import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { QREditor } from './components/QREditor';
import { Dashboard } from './components/Dashboard';
import { AnalyticsView } from './components/AnalyticsView';
import { RedirectHandler } from './components/RedirectHandler';
import { LoginModal } from './components/LoginModal';
import { ApiDocsModal } from './components/ApiDocsModal';
import { SchemaModal } from './components/SchemaModal';
import { QRCodeRecord, AuthUser } from './types';
import { fetchQRCodes } from './lib/supabase';
import { getStoredAuth, logoutAdmin } from './lib/auth';

export const App: React.FC = () => {
  const getInitialTab = (): 'editor' | 'dashboard' | 'analytics' => {
    if (typeof window === 'undefined') return 'editor';
    const hash = window.location.hash;
    if (hash.includes('/dashboard')) return 'dashboard';
    if (hash.includes('/analytics')) return 'analytics';
    const saved = localStorage.getItem('vcode_active_tab');
    if (saved === 'dashboard' || saved === 'analytics') return saved;
    return 'editor';
  };

  const [activeTab, setActiveTabState] = useState<'editor' | 'dashboard' | 'analytics'>(getInitialTab);

  const setActiveTab = (tab: 'editor' | 'dashboard' | 'analytics') => {
    setActiveTabState(tab);
    try {
      localStorage.setItem('vcode_active_tab', tab);
      if (tab === 'dashboard') {
        window.location.hash = '#/dashboard';
      } else if (tab === 'analytics') {
        window.location.hash = '#/analytics';
      } else {
        window.location.hash = '#/';
      }
    } catch (e) {
      console.warn('Failed to save tab:', e);
    }
  };
  const [qrList, setQrList] = useState<QRCodeRecord[]>([]);
  const [editingQR, setEditingQR] = useState<QRCodeRecord | null>(null);
  const [analyticsQR, setAnalyticsQR] = useState<QRCodeRecord | null>(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isApiModalOpen, setIsApiModalOpen] = useState(false);
  const [isSchemaModalOpen, setIsSchemaModalOpen] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => getStoredAuth());
  const [redirectSlug, setRedirectSlug] = useState<string | null>(null);

  const loadQRs = async () => {
    const list = await fetchQRCodes();
    setQrList(list);
  };

  useEffect(() => {
    loadQRs();
  }, []);

  // Check URL pathname for redirect route e.g. /r/:slug or hash #/r/:slug
  useEffect(() => {
    const checkRedirect = () => {
      const path = window.location.pathname;
      const hash = window.location.hash;

      const pathMatch = path.match(/^\/r\/([a-zA-Z0-9_-]+)/);
      if (pathMatch && pathMatch[1]) {
        setRedirectSlug(pathMatch[1]);
        return;
      }

      const hashMatch = hash.match(/^#\/r\/([a-zA-Z0-9_-]+)/);
      if (hashMatch && hashMatch[1]) {
        setRedirectSlug(hashMatch[1]);
        return;
      }
      // Sync navigation tabs from hash
      if (hash.includes('/dashboard')) {
        setActiveTabState('dashboard');
      } else if (hash.includes('/analytics')) {
        setActiveTabState('analytics');
      } else if (hash === '#/' || hash === '' || hash.includes('/studio')) {
        setActiveTabState('editor');
      }
    };

    checkRedirect();
    window.addEventListener('popstate', checkRedirect);
    window.addEventListener('hashchange', checkRedirect);
    return () => {
      window.removeEventListener('popstate', checkRedirect);
      window.removeEventListener('hashchange', checkRedirect);
    };
  }, []);

  const handleEditQR = (qr: QRCodeRecord) => {
    setEditingQR(qr);
    setActiveTab('editor');
  };

  const handleViewAnalytics = (qr: QRCodeRecord) => {
    setAnalyticsQR(qr);
    setActiveTab('analytics');
  };

  const handleSavedQR = async (savedRecord: QRCodeRecord) => {
    setEditingQR(null);
    setAnalyticsQR(savedRecord);
    setQrList((prev) => {
      const exists = prev.some((q) => q.id === savedRecord.id);
      if (exists) {
        return prev.map((q) => (q.id === savedRecord.id ? savedRecord : q));
      }
      return [savedRecord, ...prev];
    });
    setActiveTab('dashboard');
    await loadQRs();
  };

  const handleLogout = () => {
    logoutAdmin();
    setAuthUser(null);
    setActiveTab('editor');
  };

  // If visiting /r/:slug, render redirect handler
  if (redirectSlug) {
    return (
      <RedirectHandler 
        slug={redirectSlug} 
        onGoHome={() => {
          window.location.pathname = '/';
          setRedirectSlug(null);
        }} 
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#08080a] text-zinc-100 flex flex-col font-sans relative overflow-x-clip selection:bg-gold-500 selection:text-black">
      {/* Ambient Dark Gold Lights */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[620px] h-[340px] rounded-full bg-gradient-to-b from-amber-500/15 via-yellow-600/10 to-transparent blur-[120px] animate-float-slow" />
        <div className="absolute top-20 -right-20 w-[540px] h-[540px] rounded-full bg-amber-600/12 blur-[150px] animate-float-reverse" />
        <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-[480px] h-[480px] rounded-full bg-yellow-700/10 blur-[160px] animate-float-slow" />
        <div className="absolute -bottom-40 left-10 w-[600px] h-[600px] rounded-full bg-amber-900/12 blur-[160px] animate-float-reverse" />
      </div>

      {/* Floating Dark Gold Navbar */}
      <div className="relative z-40 w-full pt-3 px-4 sm:px-6 lg:px-8">
        <Navbar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          qrCount={qrList.length}
          authUser={authUser}
          onOpenLogin={() => setIsLoginModalOpen(true)}
          onLogout={handleLogout}
          onOpenApiDocs={() => setIsApiModalOpen(true)}
        />
      </div>

      {/* Main Content Area */}
      <main className="flex-1 relative z-10">
        {activeTab === 'editor' && (
          <QREditor
            key={editingQR?.id || 'new-qr'}
            initialQR={editingQR}
            onSaved={handleSavedQR}
            onNavigateToDashboard={() => setActiveTab('dashboard')}
            authUser={authUser}
            onOpenLogin={() => setIsLoginModalOpen(true)}
          />
        )}

        {activeTab === 'dashboard' && (
          <Dashboard
            qrList={qrList}
            onRefresh={loadQRs}
            onSelectAnalytics={handleViewAnalytics}
            onSelectEdit={handleEditQR}
            onCreateNew={() => {
              setEditingQR(null);
              setActiveTab('editor');
            }}
            onOpenSchemaModal={() => setIsSchemaModalOpen(true)}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsView
            qr={analyticsQR || qrList[0] || null}
            onBack={() => setActiveTab('dashboard')}
            onEdit={handleEditQR}
            onNavigateToStudio={() => setActiveTab('editor')}
          />
        )}
      </main>

      {/* Clean Minimal Footer */}
      <footer className="relative z-10 border-t border-gold-metallic/15 py-6 px-4 bg-black/40 backdrop-blur-xl text-center text-xs text-zinc-400 mt-12">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img 
              src="/vcode-logo.webp" 
              alt="vcode" 
              className="h-8 w-auto object-contain drop-shadow-[0_0_15px_rgba(229,184,88,0.4)] opacity-95 hover:opacity-100 hover:scale-105 transition-all" 
            />
            <span className="text-zinc-600">•</span>
            <span className="text-zinc-400 font-accent text-xs">
              by arsya ridwan
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs font-accent">
            <button 
              onClick={() => setIsApiModalOpen(true)}
              className="text-zinc-400 hover:text-gold-300 transition-colors cursor-pointer"
            >
              Developer API
            </button>
            <span className="text-zinc-600">•</span>
            <span className="text-zinc-500">Error Correction Level 'H'</span>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onLoginSuccess={(user) => {
          setAuthUser(user);
        }}
      />

      <ApiDocsModal
        isOpen={isApiModalOpen}
        onClose={() => setIsApiModalOpen(false)}
      />

      <SchemaModal
        isOpen={isSchemaModalOpen}
        onClose={() => setIsSchemaModalOpen(false)}
      />
    </div>
  );
};

export default App;
