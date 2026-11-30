import React, { useState, useEffect } from 'react';
import { QRCodeRecord, AnalyticsSummary } from '../types';
import { fetchAnalytics, recordScan } from '../lib/supabase';
import { 
  BarChart3, 
  ArrowLeft, 
  Smartphone, 
  Globe2, 
  Users, 
  Eye, 
  Clock, 
  ExternalLink, 
  RefreshCw,
  TrendingUp,
  Check
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';

interface AnalyticsViewProps {
  qr: QRCodeRecord | null | undefined;
  onBack: () => void;
  onEdit?: (qr: QRCodeRecord) => void;
  onNavigateToStudio?: () => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ qr, onBack, onEdit, onNavigateToStudio }) => {
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [justSimulated, setJustSimulated] = useState(false);

  const qrId = qr?.id;

  const loadData = async () => {
    if (!qrId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const summary = await fetchAnalytics(qrId);
    setData(summary);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [qrId]);

  const handleSimulateScan = async () => {
    if (!qrId) return;
    setSimulating(true);
    await recordScan(qrId);
    await loadData();
    setSimulating(false);
    setJustSimulated(true);
    setTimeout(() => setJustSimulated(false), 3000);
  };

  // Safe Empty State if no QR selected or available
  if (!qr) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-6 animate-fadeIn">
        <div className="w-16 h-16 rounded-3xl bg-gold-500/10 border border-gold-metallic/30 flex items-center justify-center mx-auto text-gold-300 shadow-[0_0_25px_rgba(229,184,88,0.25)]">
          <BarChart3 className="w-8 h-8 text-gold-metallic" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-white font-display">No Campaign Telemetry Available</h2>
          <p className="text-xs text-zinc-400 font-accent max-w-md mx-auto leading-relaxed">
            There are currently no active QR campaigns with telemetry. Create and publish a QR code in the Studio to inspect real-time scan analytics.
          </p>
        </div>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            onClick={onBack}
            className="px-6 py-2.5 rounded-xl dark-gold-inactive-button text-xs font-bold font-mono transition-all cursor-pointer"
          >
            Go to Dashboard
          </button>
          {onNavigateToStudio && (
            <button
              onClick={onNavigateToStudio}
              className="px-6 py-2.5 rounded-xl dark-gold-glow-button text-xs font-bold font-mono transition-all cursor-pointer"
            >
              Open Studio
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
      {/* Header bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="p-2.5 rounded-2xl dark-gold-inactive-button transition-all"
            title="Back to Dashboard"
          >
            <ArrowLeft className="w-5 h-5 text-gold-300" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight drop-shadow-[0_2px_10px_rgba(255,255,255,0.1)] font-display">
                {qr.title}
              </h1>
              <span className={`px-3 py-0.5 rounded-full text-xs font-semibold backdrop-blur-md ${
                qr.is_active 
                  ? 'bg-gold-500/20 text-gold-300 border border-gold-metallic/40 shadow-[0_0_10px_rgba(229,184,88,0.3)]' 
                  : 'bg-zinc-800/60 text-zinc-400 border border-white/[0.06]'
              }`}>
                {qr.is_active ? 'Active' : 'Paused'}
              </span>
            </div>
            <div className="flex items-center gap-3 mt-1.5 text-xs text-zinc-400">
              <span className="font-mono text-gold-300 bg-gold-500/10 border border-gold-metallic/25 px-2 py-0.5 rounded-full">
                /r/{qr.slug}
              </span>
              <span>•</span>
              <a 
                href={qr.target_url} 
                target="_blank" 
                rel="noreferrer" 
                className="hover:underline hover:text-white flex items-center gap-1 truncate max-w-xs md:max-w-md font-mono"
              >
                {qr.target_url}
                <ExternalLink className="w-3 h-3 flex-shrink-0" />
              </a>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {onEdit && (
            <button
              onClick={() => onEdit(qr)}
              className="px-4 py-2 rounded-xl dark-gold-inactive-button text-sm font-medium transition-all cursor-pointer"
            >
              Edit Design in Studio
            </button>
          )}
          <button
            onClick={loadData}
            disabled={loading}
            className="p-2.5 rounded-xl dark-gold-inactive-button transition-all"
            title="Refresh Scan Data"
          >
            <RefreshCw className={`w-4 h-4 text-gold-300 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Simulator Quick-Bar with Gold Accent */}
      <div className="glass-panel rounded-3xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-60 h-60 bg-gold-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center gap-3.5 relative z-10">
          <div className="w-11 h-11 rounded-2xl bg-gold-500/15 border border-gold-metallic/30 flex items-center justify-center text-gold-300 shadow-[0_0_15px_rgba(229,184,88,0.25)]">
            <TrendingUp className="w-5 h-5 text-gold-metallic" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white tracking-wide">
              Live Telemetry Simulation
            </h3>
            <p className="text-xs text-zinc-400">
              Test real-time visitor tracking and device analytics on the fly
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 relative z-10">
          {justSimulated && (
            <span className="flex items-center gap-1 text-xs font-semibold text-gold-300 animate-pulse mr-2 drop-shadow">
              <Check className="w-4 h-4 text-gold-metallic" /> Scan Recorded!
            </span>
          )}
          <button
            disabled={simulating}
            onClick={handleSimulateScan}
            className="px-4 py-2 rounded-xl text-xs font-bold dark-gold-glow-button transition-all flex items-center gap-1.5 cursor-pointer shadow-lg"
          >
            <Smartphone className="w-3.5 h-3.5 text-gold-metallic" />
            {simulating ? 'Recording...' : 'Simulate Phone Scan'}
          </button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-panel rounded-3xl p-5 shadow-lg relative overflow-hidden group">
          <div className="flex items-center justify-between text-zinc-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider font-mono">Total Scans</span>
            <div className="w-8 h-8 rounded-xl bg-gold-500/10 border border-gold-metallic/20 flex items-center justify-center text-gold-300">
              <Eye className="w-4 h-4 text-gold-metallic" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-white tracking-tight drop-shadow font-mono">
            {data?.totalScans ?? 0}
          </div>
          <p className="text-xs text-zinc-400 mt-1">Across all devices</p>
        </div>

        <div className="glass-panel rounded-3xl p-5 shadow-lg relative overflow-hidden group">
          <div className="flex items-center justify-between text-zinc-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider font-mono">Unique Reach</span>
            <div className="w-8 h-8 rounded-xl bg-gold-500/10 border border-gold-metallic/20 flex items-center justify-center text-gold-300">
              <Users className="w-4 h-4 text-gold-metallic" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-white tracking-tight drop-shadow font-mono">
            {data?.uniqueVisitors ?? 0}
          </div>
          <p className="text-xs text-zinc-400 mt-1">Unique estimated users</p>
        </div>

        <div className="glass-panel rounded-3xl p-5 shadow-lg relative overflow-hidden group">
          <div className="flex items-center justify-between text-zinc-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider font-mono">Mobile Share</span>
            <div className="w-8 h-8 rounded-xl bg-gold-500/10 border border-gold-metallic/20 flex items-center justify-center text-gold-300">
              <Smartphone className="w-4 h-4 text-gold-metallic" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-white tracking-tight drop-shadow font-mono">
            {data?.mobilePercentage ?? 0}%
          </div>
          <p className="text-xs text-zinc-400 mt-1">Mobile camera scanners</p>
        </div>

        <div className="glass-panel rounded-3xl p-5 shadow-lg relative overflow-hidden group">
          <div className="flex items-center justify-between text-zinc-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider font-mono">Top OS</span>
            <div className="w-8 h-8 rounded-xl bg-gold-500/10 border border-gold-metallic/20 flex items-center justify-center text-gold-300">
              <Globe2 className="w-4 h-4 text-gold-metallic" />
            </div>
          </div>
          <div className="text-2xl font-bold text-white capitalize truncate drop-shadow">
            {data?.topOS || 'None'}
          </div>
          <p className="text-xs text-zinc-400 mt-1 truncate">{data?.topBrowser || 'Browser'}</p>
        </div>
      </div>

      {/* Main Chart Section (Pure Gold Gradient) */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 shadow-2xl space-y-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-gold-500/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="relative z-10">
          <h2 className="text-lg font-bold text-white flex items-center gap-2 font-display">
            <BarChart3 className="w-5 h-5 text-gold-300" />
            Scan Trajectory (Last 14 Days)
          </h2>
          <p className="text-xs text-zinc-400">
            Daily frequency of visitor scans recorded for this dynamic visual QR code
          </p>
        </div>

        <div className="h-64 sm:h-72 w-full pt-4 relative z-10">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data?.chartData || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="goldScanGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#e5b858" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="#e5b858" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(229,184,88,0.1)" />
              <XAxis 
                dataKey="date" 
                tick={{ fontSize: 11, fill: '#d4af37' }} 
                axisLine={false}
                tickLine={false}
              />
              <YAxis 
                allowDecimals={false} 
                tick={{ fontSize: 11, fill: '#d4af37' }} 
                axisLine={false}
                tickLine={false}
              />
              <Tooltip 
                contentStyle={{
                  backgroundColor: 'rgba(10, 10, 14, 0.95)',
                  backdropFilter: 'blur(16px)',
                  borderColor: 'rgba(229, 184, 88, 0.3)',
                  borderRadius: '16px',
                  color: '#fef3c7',
                  fontSize: '12px',
                  boxShadow: '0 10px 30px rgba(0,0,0,0.7)'
                }}
              />
              <Area 
                type="monotone" 
                dataKey="scans" 
                stroke="#e5b858" 
                strokeWidth={3} 
                fillOpacity={1} 
                fill="url(#goldScanGradient)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Breakdowns & Recent Scans Table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-6">
          <div className="glass-panel rounded-3xl p-6 shadow-xl space-y-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-gold-300" />
              Device Distribution
            </h3>

            {!data || data.deviceBreakdown.length === 0 ? (
              <p className="text-xs text-zinc-500 py-4">No scan data logged yet.</p>
            ) : (
              <div className="space-y-3">
                {data.deviceBreakdown.map((item) => {
                  const total = data.totalScans || 1;
                  const pct = Math.round((item.count / total) * 100);
                  return (
                    <div key={item.name} className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-zinc-300 capitalize">
                          {item.name}
                        </span>
                        <span className="text-gold-300 font-mono">
                          {item.count} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full bg-white/[0.06] h-2 rounded-full overflow-hidden p-[1px]">
                        <div 
                          className="bg-gradient-to-r from-amber-600 to-yellow-400 h-full rounded-full transition-all duration-500 shadow-[0_0_8px_rgba(229,184,88,0.5)]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="glass-panel rounded-3xl p-6 shadow-xl space-y-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
              <Globe2 className="w-4 h-4 text-gold-300" />
              Operating System
            </h3>

            {!data || data.osBreakdown.length === 0 ? (
              <p className="text-xs text-zinc-500 py-4">No scan data logged yet.</p>
            ) : (
              <div className="space-y-3">
                {data.osBreakdown.map((item) => {
                  const total = data.totalScans || 1;
                  const pct = Math.round((item.count / total) * 100);
                  return (
                    <div key={item.name} className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-zinc-300">
                          {item.name}
                        </span>
                        <span className="text-gold-300 font-mono">
                          {item.count} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full bg-white/[0.06] h-2 rounded-full overflow-hidden p-[1px]">
                        <div 
                          className="bg-gradient-to-r from-gold-600 to-yellow-400 h-full rounded-full transition-all duration-500 shadow-[0_0_8px_rgba(229,184,88,0.5)]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Live Scan Event Logs Table */}
        <div className="lg:col-span-2 glass-panel rounded-3xl p-6 shadow-xl flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
              <Clock className="w-4 h-4 text-gold-300" />
              Recent Scan Logs ({data?.recentLogs.length ?? 0})
            </h3>
            <span className="text-xs text-gold-300 font-mono">Live Telemetry</span>
          </div>

          {!data || data.recentLogs.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-zinc-500">
              <Clock className="w-8 h-8 mb-2 opacity-50 text-gold-metallic" />
              <p className="text-sm font-medium">No scan logs captured yet</p>
              <p className="text-xs text-zinc-500 mt-1">
                Scan the QR code with your phone camera or use the simulation button above.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto flex-1 max-h-96">
              <table className="w-full text-left text-xs">
                <thead className="bg-white/[0.04] text-gold-300 uppercase font-semibold font-mono border-b border-gold-metallic/20">
                  <tr>
                    <th className="py-2.5 px-3 rounded-l-xl">Time</th>
                    <th className="py-2.5 px-3">Device</th>
                    <th className="py-2.5 px-3">OS</th>
                    <th className="py-2.5 px-3">Browser</th>
                    <th className="py-2.5 px-3 rounded-r-xl">Location</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04] font-mono">
                  {data.recentLogs.map((log) => {
                    const time = new Date(log.scanned_at).toLocaleString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    });
                    return (
                      <tr key={log.id} className="hover:bg-white/[0.03] transition-colors">
                        <td className="py-3 px-3 text-zinc-400 whitespace-nowrap">
                          {time}
                        </td>
                        <td className="py-3 px-3 font-medium text-white capitalize">
                          {log.device_type}
                        </td>
                        <td className="py-3 px-3 text-zinc-300">
                          {log.os}
                        </td>
                        <td className="py-3 px-3 text-zinc-300">
                          {log.browser}
                        </td>
                        <td className="py-3 px-3 text-zinc-400">
                          {log.city ? `${log.city}, ${log.country}` : log.country}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
