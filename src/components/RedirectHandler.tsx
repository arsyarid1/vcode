import React, { useEffect, useState } from 'react';
import { getQRCodeBySlug, recordScan } from '../lib/supabase';
import { QRCodeRecord } from '../types';
import { ShieldAlert, CheckCircle2, Loader2, ArrowRight } from 'lucide-react';
import { detectClient } from '../utils/userAgent';

interface RedirectHandlerProps {
  slug: string;
  onGoHome: () => void;
}

export const RedirectHandler: React.FC<RedirectHandlerProps> = ({ slug, onGoHome }) => {
  const [loading, setLoading] = useState(true);
  const [, setQr] = useState<QRCodeRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(2);
  const [] = useState(() => detectClient());

  useEffect(() => {
    let mounted = true;

    async function handleRedirection() {
      try {
        const found = await getQRCodeBySlug(slug);

        if (!mounted) return;

        if (!found) {
          setError(`Dynamic QR code with slug "${slug}" was not found or has been removed.`);
          setLoading(false);
          return;
        }

        if (!found.is_active) {
          setQr(found);
          setError('This dynamic QR code campaign is currently paused or inactive.');
          setLoading(false);
          return;
        }

        setQr(found);

        // Record scan analytics log
        await recordScan(found.id);

        setLoading(false);

        // Start countdown to redirect
        let counter = 2;
        const interval = setInterval(() => {
          counter -= 1;
          if (mounted) setCountdown(counter);
          if (counter <= 0) {
            clearInterval(interval);
            // Redirect to target URL
            window.location.href = found.target_url;
          }
        }, 800);

        return () => clearInterval(interval);
      } catch (err: any) {
        if (mounted) {
          setError(err.message || 'Error resolving dynamic link.');
          setLoading(false);
        }
      }
    }

    handleRedirection();

    return () => {
      mounted = false;
    };
  }, [slug]);

  return (
    <div className="min-h-screen bg-[#07080f] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Ambient background glows */}
      <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-cyan-500/20 blur-[120px]" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-violet-600/20 blur-[130px]" />

      <div className="max-w-md w-full glass-panel rounded-3xl p-8 border border-white/15 text-center space-y-6 shadow-[0_25px_60px_rgba(0,0,0,0.7)] relative z-10">
        {/* Glow */}
        <div className="w-16 h-16 rounded-2xl bg-brand-400/15 border border-brand-400/30 flex items-center justify-center mx-auto text-brand-300 shadow-[0_0_20px_rgba(45,212,191,0.25)]">
          {loading ? (
            <Loader2 className="w-8 h-8 animate-spin" />
          ) : error ? (
            <ShieldAlert className="w-8 h-8 text-rose-400" />
          ) : (
            <CheckCircle2 className="w-8 h-8 text-emerald-400" />
          )}
        </div>

        {/* Content */}
        {loading ? (
          <div className="space-y-2">
            <h2 className="text-xl font-bold font-mono text-white">Resolving Dynamic Signal...</h2>
            <p className="text-xs text-zinc-400 font-mono">Routing through VCode Analytics Engine</p>
          </div>
        ) : error ? (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-white font-mono">Campaign Notice</h2>
            <div className="p-4 rounded-2xl bg-rose-950/40 border border-rose-800/60 text-rose-300 text-xs font-mono">
              {error}
            </div>
            <button
              onClick={onGoHome}
              className="px-6 py-2.5 rounded-xl glass-button-secondary text-xs font-mono transition-all cursor-pointer"
            >
              Return to VCode Studio
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-white tracking-tight">Signal Verified</h2>
              <p className="text-xs text-zinc-400 font-mono">Redirecting you to target destination</p>
            </div>

            <div className="p-3 rounded-2xl glass-panel-subtle text-xs text-zinc-300 font-mono flex items-center justify-center gap-2">
              <span>Redirecting in</span>
              <span className="font-bold text-brand-300 text-sm">{countdown}s</span>
              <ArrowRight className="w-3.5 h-3.5 text-brand-400 animate-pulse" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
