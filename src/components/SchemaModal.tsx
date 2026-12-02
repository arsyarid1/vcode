import React, { useState } from 'react';
import { X, Copy, Check, Database, ExternalLink, Sparkles } from 'lucide-react';

interface SchemaModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SchemaModal: React.FC<SchemaModalProps> = ({ isOpen, onClose }) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const sqlSchema = `-- =========================================================================
-- VCODE: Visual & Halftone QR Code Studio with Dynamic Tracking
-- Supabase PostgreSQL Schema Script
-- =========================================================================

-- 1. Create table: qr_codes
create table if not exists public.qr_codes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  title text not null default 'Untitled QR Code',
  slug text unique not null,
  target_url text not null,
  type text not null default 'dynamic_url',
  design_config jsonb not null default '{}'::jsonb,
  qr_type text default 'dynamic_url',
  qr_config_json jsonb default '{}'::jsonb,
  image_preview text,
  is_active boolean not null default true,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

-- Index for instant short slug redirects
create index if not exists idx_qr_codes_slug on public.qr_codes(slug);
create index if not exists idx_qr_codes_created_at on public.qr_codes(created_at desc);

-- 2. Create table: scan_logs
create table if not exists public.scan_logs (
  id uuid primary key default gen_random_uuid(),
  qr_id uuid not null references public.qr_codes(id) on delete cascade,
  scanned_at timestamp with time zone not null default now(),
  user_agent text,
  device_type text,
  os text,
  browser text,
  referrer text,
  country text default 'Global',
  city text
);

-- Index for high speed aggregation in dashboard
create index if not exists idx_scan_logs_qr_id on public.scan_logs(qr_id);
create index if not exists idx_scan_logs_scanned_at on public.scan_logs(scanned_at desc);

-- 3. Enable Row Level Security (RLS)
alter table public.qr_codes enable row level security;
alter table public.scan_logs enable row level security;

-- Policies: Allow public anonymous reads & writes
drop policy if exists "Allow public read qr_codes" on public.qr_codes;
create policy "Allow public read qr_codes" on public.qr_codes for select using (true);
drop policy if exists "Allow public insert qr_codes" on public.qr_codes;
create policy "Allow public insert qr_codes" on public.qr_codes for insert with check (true);
drop policy if exists "Allow public update qr_codes" on public.qr_codes;
create policy "Allow public update qr_codes" on public.qr_codes for update using (true);
drop policy if exists "Allow public delete qr_codes" on public.qr_codes;
create policy "Allow public delete qr_codes" on public.qr_codes for delete using (true);

drop policy if exists "Allow public read scan_logs" on public.scan_logs;
create policy "Allow public read scan_logs" on public.scan_logs for select using (true);
drop policy if exists "Allow public insert scan_logs" on public.scan_logs;
create policy "Allow public insert scan_logs" on public.scan_logs for insert with check (true);`;

  const handleCopy = () => {
    navigator.clipboard.writeText(sqlSchema);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-fadeIn">
      <div className="glass-panel rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-[0_25px_60px_rgba(0,0,0,0.7)] border border-white/15 overflow-hidden relative">
        {/* Ambient Top Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-32 bg-brand-400/15 rounded-full blur-2xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/[0.08] relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-brand-400/15 border border-brand-400/30 text-brand-300 flex items-center justify-center shadow-[0_0_15px_rgba(45,212,191,0.2)]">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white tracking-tight">
                Supabase SQL Setup
              </h3>
              <p className="text-xs text-zinc-400">
                Execute this script in your Supabase SQL Editor to enable cloud persistence
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-white glass-panel-subtle transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 pb-2 space-y-4 overflow-y-auto flex-1 relative z-10">
          <div className="flex items-start gap-3 p-4 rounded-2xl bg-brand-400/10 border border-brand-400/25 text-zinc-300 text-xs leading-relaxed backdrop-blur-md">
            <Sparkles className="w-5 h-5 text-brand-300 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-brand-300">Instant Local & Cloud Architecture: </span>
              The studio works 100% out of the box using LocalStorage fallback! To persist data to your Supabase project, execute the SQL below in your Supabase SQL Editor.
            </div>
          </div>

          <div className="relative">
            <div className="flex items-center justify-between bg-black/60 px-4 py-2.5 rounded-t-2xl text-xs font-mono text-zinc-400 border border-white/[0.08] border-b-0">
              <span className="text-brand-300">supabase_schema.sql</span>
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 text-xs text-brand-300 hover:text-brand-200 font-sans font-semibold transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Copied to Clipboard!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy SQL</span>
                  </>
                )}
              </button>
            </div>
            <pre className="bg-black/80 p-4 rounded-b-2xl text-xs font-mono text-zinc-300 overflow-x-auto max-h-64 border border-white/[0.08] leading-relaxed select-all">
              {sqlSchema}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-white/[0.08] bg-white/[0.02] backdrop-blur-md flex flex-col sm:flex-row items-center justify-between gap-3 relative z-10">
          <a
            href="https://supabase.com/dashboard/project/olpbkpcuvoktfairsytz/sql/new"
            target="_blank"
            rel="noreferrer"
            className="text-xs text-brand-300 hover:text-brand-200 hover:underline flex items-center gap-1 font-medium"
          >
            Open Supabase Dashboard
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl glass-button-primary font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
