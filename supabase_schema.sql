-- =========================================================================
-- VCODE: Visual & Halftone QR Code Studio with Dynamic Tracking
-- Supabase PostgreSQL Schema Script
-- Compatible with visualcodes.aleksandra.design/studio architecture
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
  -- compatibility columns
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

-- Policies: Allow public anonymous reads & writes for demo / studio usage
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
create policy "Allow public insert scan_logs" on public.scan_logs for insert with check (true);
