import React, { useState, useEffect } from 'react';
import { QRCodeRecord } from '../types';
import { updateTargetUrl, toggleQRActive, deleteQRCode, checkSupabaseStatus } from '../lib/supabase';
import { 
  Search, Link2, ExternalLink, BarChart3, Edit3, Trash2, 
  Power, Check, Copy, Plus, CheckCircle2, QrCode, Sparkles, Database, Zap
} from 'lucide-react';

interface DashboardProps {
  qrList: QRCodeRecord[];
  onRefresh: () => void;
  onSelectAnalytics: (qr: QRCodeRecord) => void;
  onSelectEdit: (qr: QRCodeRecord) => void;
  onCreateNew: () => void;
  onOpenSchemaModal?: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  qrList,
  onRefresh,
  onSelectAnalytics,
  onSelectEdit,
  onCreateNew,
  onOpenSchemaModal
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [editingTargetId, setEditingTargetId] = useState<string | null>(null);
  const [newTargetUrl, setNewTargetUrl] = useState('');
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [dbStatus, setDbStatus] = useState<{ connected: boolean; tablesReady: boolean; message: string } | null>(null);

  useEffect(() => {
    checkSupabaseStatus().then(setDbStatus);
  }, []);

  const filteredQRs = qrList.filter((qr) => 
    qr.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    qr.slug.toLowerCase().includes(searchTerm.toLowerCase()) ||
    qr.target_url.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCopyLink = (qr: QRCodeRecord) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://vcode.dev';
    const urlToCopy = qr.type === 'dynamic_url' ? `${origin}/r/${qr.slug}` : qr.target_url;
    navigator.clipboard?.writeText(urlToCopy);
    setCopiedSlug(qr.id);
    setTimeout(() => setCopiedSlug(null), 2000);
  };

  const handleStartEditTarget = (qr: QRCodeRecord) => {
    setEditingTargetId(qr.id);
    setNewTargetUrl(qr.target_url);
  };

  const handleSaveTarget = async (id: string) => {
    if (!newTargetUrl) return;
    await updateTargetUrl(id, newTargetUrl);
    setEditingTargetId(null);
    setStatusMessage('Target URL updated successfully without modifying QR image!');
    setTimeout(() => setStatusMessage(null), 3000);
    onRefresh();
  };

  const handleToggleActive = async (id: string, currentStatus: boolean) => {
    await toggleQRActive(id, !currentStatus);
    onRefresh();
  };

  const handleDelete = async (qr: QRCodeRecord) => {
    if (window.confirm(`Delete QR code "${qr.title}"? Associated scan logs will be removed.`)) {
      await deleteQRCode(qr.id);
      onRefresh();
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Banner & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs uppercase tracking-wider text-brand-300 font-semibold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-brand-400" />
              Campaign Management
            </span>
            <span className="text-zinc-500">•</span>
            <span className="text-xs text-zinc-400 font-mono">{qrList.length} Active Campaigns</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-1 drop-shadow-[0_2px_12px_rgba(255,255,255,0.1)]">
            QR Campaigns Dashboard
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm mt-1">
            Manage your dynamic visual QR codes, edit redirect destinations in real-time, and inspect telemetry.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {dbStatus && (
            <button
              onClick={onOpenSchemaModal}
              className={`px-3 py-1.5 rounded-xl text-xs font-mono flex items-center gap-1.5 border transition-all cursor-pointer ${
                dbStatus.tablesReady
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                  : dbStatus.connected
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.2)]'
                  : 'bg-zinc-800/60 border-zinc-700 text-zinc-400'
              }`}
              title={dbStatus.message}
            >
              <Database className="w-3.5 h-3.5" />
              <span>{dbStatus.tablesReady ? 'Supabase Connected' : dbStatus.connected ? 'Supabase: SQL Setup Required' : 'Local Storage Mode'}</span>
            </button>
          )}

          <button
            onClick={onCreateNew}
            className="px-5 py-2.5 rounded-xl glass-button-primary font-bold text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer shadow-lg"
          >
            <Plus className="w-4 h-4" />
            <span>Create New QR</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 backdrop-blur-md text-emerald-300 text-xs font-mono flex items-center gap-2 shadow-[0_4px_16px_rgba(52,211,153,0.15)] animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-300" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Glass Search Input Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search campaigns by title, slug, or destination URL..."
          className="w-full glass-input rounded-2xl pl-11 pr-4 py-3.5 text-xs font-mono text-white placeholder-zinc-500 focus:outline-none"
        />
      </div>

      {/* QR List Grid */}
      {filteredQRs.length === 0 ? (
        <div className="p-16 text-center glass-panel rounded-3xl border border-dashed border-white/[0.1] space-y-4">
          <div className="w-14 h-14 rounded-2xl glass-panel-subtle flex items-center justify-center mx-auto text-zinc-400 shadow-md">
            <Search className="w-6 h-6 text-brand-300" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-white font-mono">No Campaigns Found</h3>
            <p className="text-xs text-zinc-400 font-mono">
              Try searching with another keyword or click "Create New QR" to design your first visual code.
            </p>
          </div>
          <button
            onClick={onCreateNew}
            className="px-4 py-2 rounded-xl glass-button-primary font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Create QR Code
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredQRs.map((qr) => (
            <div
              key={qr.id}
              className="glass-panel-interactive rounded-3xl p-6 flex flex-col justify-between space-y-5 group relative overflow-hidden"
            >
              {/* Subtle Ambient Card Glow */}
              <div className="absolute top-0 right-0 w-36 h-36 bg-brand-400/10 rounded-full blur-2xl pointer-events-none group-hover:bg-brand-400/20 transition-all duration-500" />

              <div className="space-y-4 relative z-10">
                {/* Header Row: Title & Active Toggle */}
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <h3 className="text-base font-bold text-white truncate group-hover:text-brand-300 transition-colors">
                      {qr.title}
                    </h3>
                    <div className="flex items-center gap-2 text-[11px] font-mono flex-wrap">
                      {qr.type === 'dynamic_url' ? (
                        <span className="text-gold-300 bg-gold-500/15 border border-gold-metallic/40 px-2 py-0.5 rounded-full font-semibold flex items-center gap-1">
                          <Zap className="w-3 h-3 text-gold-metallic" />
                          /r/{qr.slug}
                        </span>
                      ) : (
                        <span className="text-zinc-300 bg-white/[0.06] border border-white/10 px-2 py-0.5 rounded-full font-semibold">
                          Static QR
                        </span>
                      )}
                      <span className="text-zinc-500">•</span>
                      <span className="text-zinc-400">
                        {new Date(qr.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleToggleActive(qr.id, qr.is_active)}
                    title={qr.is_active ? 'Click to Pause' : 'Click to Activate'}
                    className={`p-2 rounded-xl border transition-all cursor-pointer ${
                      qr.is_active
                        ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300 shadow-[0_0_10px_rgba(52,211,153,0.2)]'
                        : 'bg-zinc-800/60 border-white/[0.08] text-zinc-500'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Preview Thumbnail and Specs */}
                <div className="flex items-center gap-4 p-3 rounded-2xl glass-panel-subtle">
                  <div className="w-20 h-20 rounded-xl overflow-hidden bg-white/10 border border-white/15 shrink-0 flex items-center justify-center relative shadow-inner">
                    {qr.image_preview ? (
                      <img
                        src={qr.image_preview}
                        alt={qr.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <QrCode className="w-8 h-8 text-zinc-400" />
                    )}
                  </div>

                  <div className="space-y-1.5 flex-1 min-w-0 text-xs">
                    <div className="text-zinc-400 flex items-center justify-between">
                      <span>Total Scans</span>
                      <span className="font-bold text-white font-mono text-sm drop-shadow">
                        {qr.total_scans ?? 0}
                      </span>
                    </div>
                    <div className="text-zinc-400 flex items-center justify-between">
                      <span>ECL Level</span>
                      <span className="font-mono text-brand-300 font-semibold">H (30%)</span>
                    </div>
                    <div className="text-zinc-400 flex items-center justify-between">
                      <span>Dot Scale</span>
                      <span className="font-mono text-zinc-300">
                        {((qr.design_config?.dotScale ?? qr.qr_config_json?.dotScale ?? 0.34) * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Destination URL & Inline Editor */}
                <div className="space-y-1 text-xs">
                  <div className="flex items-center justify-between text-zinc-400">
                    <span>Target Destination:</span>
                    {editingTargetId !== qr.id && (
                      <button
                        onClick={() => handleStartEditTarget(qr)}
                        className="text-brand-300 hover:text-brand-200 hover:underline flex items-center gap-1 text-[11px]"
                      >
                        <Edit3 className="w-3 h-3" /> Edit URL
                      </button>
                    )}
                  </div>

                  {editingTargetId === qr.id ? (
                    <div className="flex items-center gap-2 mt-1">
                      <input
                        type="url"
                        value={newTargetUrl}
                        onChange={(e) => setNewTargetUrl(e.target.value)}
                        className="flex-1 glass-input rounded-xl px-2.5 py-1.5 text-xs text-white font-mono outline-none"
                      />
                      <button
                        onClick={() => handleSaveTarget(qr.id)}
                        className="px-2.5 py-1.5 rounded-xl glass-button-primary text-xs font-semibold"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingTargetId(null)}
                        className="px-2.5 py-1.5 rounded-xl glass-button-secondary text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <a
                      href={qr.target_url}
                      target="_blank"
                      rel="noreferrer"
                      className="block truncate text-zinc-300 hover:text-brand-300 font-mono text-[11px] hover:underline"
                    >
                      {qr.target_url}
                    </a>
                  )}
                </div>
              </div>

              {/* Action Buttons Footer */}
              <div className="grid grid-cols-4 gap-2 pt-3 border-t border-white/[0.06] relative z-10">
                <button
                  onClick={() => handleCopyLink(qr)}
                  title={qr.type === 'dynamic_url' ? 'Copy Tracking Short Link' : 'Copy Target URL'}
                  className="py-2 rounded-xl glass-button-secondary text-xs font-mono flex items-center justify-center gap-1 transition-all"
                >
                  {copiedSlug === qr.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">{copiedSlug === qr.id ? 'Copied' : 'Link'}</span>
                </button>

                <button
                  onClick={() => onSelectAnalytics(qr)}
                  title="View Scan Analytics"
                  className="py-2 rounded-xl glass-button-secondary text-xs flex items-center justify-center gap-1.5 transition-all text-indigo-300 hover:text-white"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Stats</span>
                </button>

                <button
                  onClick={() => onSelectEdit(qr)}
                  title="Open in Studio"
                  className="py-2 rounded-xl glass-button-primary text-xs font-semibold flex items-center justify-center gap-1.5 transition-all"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Design</span>
                </button>

                <button
                  onClick={() => handleDelete(qr)}
                  title="Delete Campaign"
                  className="py-2 rounded-xl glass-button-secondary text-xs flex items-center justify-center transition-all text-rose-400 hover:text-rose-300 hover:border-rose-400/40"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
