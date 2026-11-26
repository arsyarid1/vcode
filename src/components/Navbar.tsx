import React from 'react';
import { LayoutDashboard, BarChart3, Code2, Lock, LogOut } from 'lucide-react';
import { AuthUser } from '../types';

interface NavbarProps {
  activeTab: 'editor' | 'dashboard' | 'analytics';
  setActiveTab: (tab: 'editor' | 'dashboard' | 'analytics') => void;
  qrCount: number;
  authUser: AuthUser | null;
  onOpenLogin: () => void;
  onLogout: () => void;
  onOpenApiDocs: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  qrCount,
  authUser,
  onOpenLogin,
  onLogout,
  onOpenApiDocs
}) => {
  const isAdmin = authUser?.role === 'admin';

  return (
    <header className="glass-panel rounded-2xl w-full max-w-7xl mx-auto px-6 h-16 flex items-center justify-between transition-all duration-300 border border-gold-metallic/25 shadow-[0_10px_35px_rgba(0,0,0,0.7)]">
      {/* Brand: Plain typography 'vcode' without logo icon */}
      <div 
        className="cursor-pointer group flex items-center" 
        onClick={() => setActiveTab('editor')}
      >
        <span className="font-extrabold text-2xl tracking-tighter text-gold-300 font-display drop-shadow-[0_0_15px_rgba(229,184,88,0.5)] group-hover:text-gold-200 transition-colors">
          vcode
        </span>
      </div>

      {/* Navigation Tabs (Only when Admin is logged in, Studio tab removed as requested) */}
      {isAdmin && (
        <nav className="flex items-center p-1 rounded-xl bg-black/40 border border-gold-metallic/20 backdrop-blur-md">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all flex items-center gap-2 cursor-pointer relative ${
              activeTab === 'dashboard'
                ? 'dark-gold-glow-button font-bold text-gold-200'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Dashboard</span>
            {qrCount > 0 && (
              <span className="text-[10px] px-1.5 py-0.2 rounded-full font-bold bg-gold-500/20 text-gold-300 border border-gold-metallic/30">
                {qrCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('analytics')}
            className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'analytics'
                ? 'dark-gold-glow-button font-bold text-gold-200'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Analytics</span>
          </button>
        </nav>
      )}

      {/* Right Tools: API & Admin */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenApiDocs}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl dark-gold-inactive-button text-xs font-mono hover:text-gold-200 hover:border-gold-metallic/40 transition-all cursor-pointer"
        >
          <Code2 className="w-3.5 h-3.5 text-gold-metallic" />
          <span>API</span>
        </button>

        {isAdmin ? (
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-gold-300 hidden md:inline">
              Admin
            </span>
            <button
              onClick={onLogout}
              title="Logout from Admin"
              className="p-2 rounded-xl dark-gold-inactive-button text-zinc-400 hover:text-rose-400 transition-all cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={onOpenLogin}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl dark-gold-glow-button text-xs font-mono transition-all cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5 text-gold-metallic" />
            <span>Admin</span>
          </button>
        )}
      </div>
    </header>
  );
};
