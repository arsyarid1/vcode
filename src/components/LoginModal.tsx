import React, { useState } from 'react';
import { X, Lock, ShieldCheck, AlertCircle, KeyRound, Sparkles } from 'lucide-react';
import { loginAdmin } from '../lib/auth';
import { AuthUser } from '../types';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: AuthUser) => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose, onLoginSuccess }) => {
  const [email, setEmail] = useState('arsya@studio.io');
  const [password, setPassword] = useState('arsya2026');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const res = loginAdmin(email, password);
    if (res.success && res.user) {
      onLoginSuccess(res.user);
      onClose();
    } else {
      setError(res.error || 'Authentication failed');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="glass-panel rounded-3xl w-full max-w-md p-6 sm:p-8 space-y-6 shadow-[0_25px_60px_rgba(0,0,0,0.8)] border border-gold-metallic/30 relative overflow-hidden">
        {/* Ambient Top Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-24 bg-gold-500/20 rounded-full blur-2xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gold-500/15 border border-gold-metallic/40 flex items-center justify-center text-gold-300 shadow-[0_0_15px_rgba(229,184,88,0.3)]">
              <Lock className="w-5 h-5 text-gold-metallic" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white tracking-tight flex items-center gap-1.5 font-display">
                Admin Studio Access
                <Sparkles className="w-4 h-4 text-gold-metallic" />
              </h3>
              <p className="text-xs text-zinc-400 font-accent">Unlock Dynamic URL & Tracking Generator</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-white glass-panel-subtle transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 relative z-10">
          <div>
            <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider font-mono">
              Admin Email
            </label>
            <input
              type="text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="arsya@studio.io"
              className="mt-1.5 w-full px-4 py-2.5 rounded-xl glass-input text-white text-sm outline-none font-mono"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider font-mono">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full px-4 py-2.5 rounded-xl glass-input text-white text-sm outline-none font-mono"
            />
          </div>

          <div className="p-3 rounded-xl bg-gold-500/10 border border-gold-metallic/20 text-xs text-zinc-300 leading-relaxed">
            <span className="font-semibold text-gold-300">Default Access: </span>
            <code className="text-gold-200">arsya@studio.io</code> / <code className="text-gold-200">arsya2026</code>
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl dark-gold-glow-button font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg mt-2"
          >
            <ShieldCheck className="w-4 h-4 text-gold-metallic" />
            <span>Unlock Dynamic Studio</span>
          </button>
        </form>
      </div>
    </div>
  );
};
