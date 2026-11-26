import { createClient } from '@supabase/supabase-js';
import { QRCodeRecord, ScanLog, AnalyticsSummary, StudioDesignConfig } from '../types';
import { detectClient } from '../utils/userAgent';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  !supabaseUrl.includes('your-project')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// Local storage keys for fallback
const LOCAL_STORAGE_QR_KEY = 'vcode_qr_codes';
const LOCAL_STORAGE_LOGS_KEY = 'vcode_scan_logs';

const DEFAULT_STUDIO_CONFIG: StudioDesignConfig = {
  dotScale: 0.34,
  dotShape: 'circle',
  dotDarkColor: '#000000',
  dotLightColor: '#ffffff',
  finderStyle: 'rounded',
  finderColor: '#000000',
  bgColor: '#ffffff',
  margin: 3,
  frameStyle: 'none',
  frameText: 'SCAN ME',
  backgroundImage: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=600&auto=format&fit=crop',
  imageColorMode: 'original',
  imageContrast: 15,
  imageBrightness: 5,
  imageSharpness: 25,
  duotoneDark: '#0f172a',
  duotoneLight: '#e5b858',
  imageZoom: 1.05,
  imagePanX: 0,
  imagePanY: 0,
  subject: {
    area: 'ellipse',
    showOutline: true,
    positionX: 0,
    positionY: 8,
    width: 58,
    height: 80,
    softEdge: 35,
    onSubjectDots: 40,
    onBackgroundDots: 100,
    scanProtection: 50
  },
  errorCorrectionLevel: 'H'
};

// Default seed QR code
const DEFAULT_SEED_QR: QRCodeRecord[] = [
  {
    id: 'demo-sample-1',
    title: 'Arsya Studio — Editorial Visual QR',
    slug: 'arsya-studio',
    target_url: 'https://arsya.studio',
    type: 'dynamic_url',
    qr_type: 'dynamic_url',
    design_config: DEFAULT_STUDIO_CONFIG,
    qr_config_json: DEFAULT_STUDIO_CONFIG,
    image_preview: null,
    is_active: true,
    created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
    total_scans: 48
  },
  {
    id: 'demo-sample-2',
    title: 'Cyberpunk Neon Vibe 2026',
    slug: 'cyber2026',
    target_url: 'https://arsya.studio/projects',
    type: 'dynamic_url',
    qr_type: 'dynamic_url',
    design_config: {
      ...DEFAULT_STUDIO_CONFIG,
      dotScale: 0.32,
      dotShape: 'circle',
      finderStyle: 'dot',
      imageColorMode: 'duotone',
      duotoneDark: '#050515',
      duotoneLight: '#06b6d4',
      backgroundImage: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=600&auto=format&fit=crop'
    },
    qr_config_json: {
      ...DEFAULT_STUDIO_CONFIG,
      dotScale: 0.32,
      dotShape: 'circle',
      finderStyle: 'dot',
      imageColorMode: 'duotone',
      duotoneDark: '#050515',
      duotoneLight: '#06b6d4',
      backgroundImage: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=600&auto=format&fit=crop'
    },
    image_preview: null,
    is_active: true,
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    total_scans: 26
  }
];

// Seed mock logs for demonstration in analytics
const generateSeedLogs = (qrId: string, count: number): ScanLog[] => {
  const devices: ('mobile' | 'desktop' | 'tablet')[] = ['mobile', 'mobile', 'mobile', 'desktop', 'desktop', 'tablet'];
  const oss = ['iOS', 'iOS', 'Android', 'Android', 'Windows 10/11', 'macOS'];
  const browsers = ['Safari', 'Chrome', 'Chrome', 'Firefox', 'Edge'];
  const cities = ['Jakarta', 'Surabaya', 'Bandung', 'Bali', 'Singapore', 'Tokyo'];
  const logs: ScanLog[] = [];

  for (let i = 0; i < count; i++) {
    const daysAgo = Math.floor(Math.random() * 14);
    const date = new Date(Date.now() - daysAgo * 86400000 - Math.random() * 3600000 * 12);
    logs.push({
      id: `seed-${qrId}-${i}`,
      qr_id: qrId,
      scanned_at: date.toISOString(),
      device_type: devices[Math.floor(Math.random() * devices.length)],
      os: oss[Math.floor(Math.random() * oss.length)],
      browser: browsers[Math.floor(Math.random() * browsers.length)],
      referrer: 'Camera Scan',
      country: 'Indonesia',
      city: cities[Math.floor(Math.random() * cities.length)]
    });
  }
  return logs.sort((a, b) => new Date(b.scanned_at).getTime() - new Date(a.scanned_at).getTime());
};

function getLocalQRCodes(): QRCodeRecord[] {
  try {
    const item = localStorage.getItem(LOCAL_STORAGE_QR_KEY);
    if (!item) {
      localStorage.setItem(LOCAL_STORAGE_QR_KEY, JSON.stringify(DEFAULT_SEED_QR));
      return DEFAULT_SEED_QR;
    }
    const parsed: QRCodeRecord[] = JSON.parse(item);
    return parsed.map((q) => ({
      ...q,
      type: q.type || q.qr_type || 'dynamic_url',
      design_config: q.design_config || q.qr_config_json || DEFAULT_STUDIO_CONFIG,
      qr_type: q.type || q.qr_type || 'dynamic_url',
      qr_config_json: q.design_config || q.qr_config_json || DEFAULT_STUDIO_CONFIG
    }));
  } catch {
    return DEFAULT_SEED_QR;
  }
}

function saveLocalQRCodes(qrs: QRCodeRecord[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_QR_KEY, JSON.stringify(qrs));
  } catch (e) {
    console.warn('LocalStorage save failed:', e);
  }
}

function getLocalLogs(): ScanLog[] {
  try {
    const item = localStorage.getItem(LOCAL_STORAGE_LOGS_KEY);
    if (!item) {
      const initialLogs = [
        ...generateSeedLogs('demo-sample-1', 48),
        ...generateSeedLogs('demo-sample-2', 26)
      ];
      localStorage.setItem(LOCAL_STORAGE_LOGS_KEY, JSON.stringify(initialLogs));
      return initialLogs;
    }
    return JSON.parse(item);
  } catch {
    return [];
  }
}

function saveLocalLogs(logs: ScanLog[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_LOGS_KEY, JSON.stringify(logs));
  } catch (e) {
    console.warn('LocalStorage save logs failed:', e);
  }
}

// -------------------------------------------------------------
// Core CRUD APIs (with Supabase + LocalStorage Fallback)
// -------------------------------------------------------------

export async function fetchQRCodes(): Promise<QRCodeRecord[]> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('qr_codes')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && data && data.length > 0) {
        // Fetch scan counts
        const { data: logsData } = await supabase.from('scan_logs').select('qr_id');
        const countMap: Record<string, number> = {};
        if (logsData) {
          logsData.forEach((l) => {
            countMap[l.qr_id] = (countMap[l.qr_id] || 0) + 1;
          });
        }

        const formatted: QRCodeRecord[] = data.map((item) => ({
          ...item,
          type: item.type || item.qr_type || 'dynamic_url',
          qr_type: item.type || item.qr_type || 'dynamic_url',
          design_config: item.design_config || item.qr_config_json || DEFAULT_STUDIO_CONFIG,
          qr_config_json: item.design_config || item.qr_config_json || DEFAULT_STUDIO_CONFIG,
          total_scans: countMap[item.id] || 0
        }));

        saveLocalQRCodes(formatted);
        return formatted;
      }
    } catch (err) {
      console.warn('Supabase fetch failed, falling back to local storage:', err);
    }
  }

  // Fallback to local storage
  const localQrs = getLocalQRCodes();
  const logs = getLocalLogs();
  const countMap: Record<string, number> = {};
  logs.forEach((l) => {
    countMap[l.qr_id] = (countMap[l.qr_id] || 0) + 1;
  });

  return localQrs.map((item) => ({
    ...item,
    total_scans: countMap[item.id] || item.total_scans || 0
  }));
}

export async function saveQRCode(qr: QRCodeRecord): Promise<{ success: boolean; data?: QRCodeRecord; error?: string }> {
  const normalized: QRCodeRecord = {
    ...qr,
    type: qr.type || qr.qr_type || 'dynamic_url',
    qr_type: qr.type || qr.qr_type || 'dynamic_url',
    design_config: qr.design_config || qr.qr_config_json || DEFAULT_STUDIO_CONFIG,
    qr_config_json: qr.design_config || qr.qr_config_json || DEFAULT_STUDIO_CONFIG
  };

  // Always update local storage first (Optimistic)
  const current = getLocalQRCodes();
  const existingIdx = current.findIndex((item) => item.id === qr.id);
  let updatedList: QRCodeRecord[];
  if (existingIdx >= 0) {
    updatedList = [...current];
    updatedList[existingIdx] = { ...normalized, updated_at: new Date().toISOString() };
  } else {
    updatedList = [normalized, ...current];
  }
  saveLocalQRCodes(updatedList);

  if (isSupabaseConfigured && supabase) {
    try {
      const payload = {
        id: normalized.id,
        title: normalized.title,
        slug: normalized.slug,
        target_url: normalized.target_url,
        type: normalized.type,
        design_config: normalized.design_config,
        qr_type: normalized.type,
        qr_config_json: normalized.design_config,
        image_preview: normalized.image_preview || null,
        is_active: normalized.is_active,
        updated_at: new Date().toISOString()
      };

      const { data, error } = await supabase
        .from('qr_codes')
        .upsert(payload)
        .select()
        .single();

      if (error) {
        console.warn('Supabase save error:', error.message);
        return { success: true, data: normalized, error: error.message };
      }
      return { success: true, data: data || normalized };
    } catch (err: any) {
      console.warn('Supabase save exception:', err);
      return { success: true, data: normalized, error: err.message };
    }
  }

  return { success: true, data: normalized };
}

export async function updateTargetUrl(id: string, newTargetUrl: string): Promise<boolean> {
  const current = getLocalQRCodes();
  const target = current.find((q) => q.id === id);
  if (target) {
    target.target_url = newTargetUrl;
    target.updated_at = new Date().toISOString();
    saveLocalQRCodes(current);
  }

  if (isSupabaseConfigured && supabase) {
    try {
      await supabase
        .from('qr_codes')
        .update({ target_url: newTargetUrl, updated_at: new Date().toISOString() })
        .eq('id', id);
    } catch (err) {
      console.warn('Supabase updateTargetUrl error:', err);
    }
  }
  return true;
}

export async function toggleQRActive(id: string, isActive: boolean): Promise<boolean> {
  const current = getLocalQRCodes();
  const target = current.find((q) => q.id === id);
  if (target) {
    target.is_active = isActive;
    target.updated_at = new Date().toISOString();
    saveLocalQRCodes(current);
  }

  if (isSupabaseConfigured && supabase) {
    try {
      await supabase
        .from('qr_codes')
        .update({ is_active: isActive, updated_at: new Date().toISOString() })
        .eq('id', id);
    } catch (err) {
      console.warn('Supabase toggleQRActive error:', err);
    }
  }
  return true;
}

export async function deleteQRCode(id: string): Promise<boolean> {
  const current = getLocalQRCodes().filter((q) => q.id !== id);
  saveLocalQRCodes(current);

  const logs = getLocalLogs().filter((l) => l.qr_id !== id);
  saveLocalLogs(logs);

  if (isSupabaseConfigured && supabase) {
    try {
      await supabase.from('qr_codes').delete().eq('id', id);
    } catch (err) {
      console.warn('Supabase deleteQRCode error:', err);
    }
  }
  return true;
}

export async function getQRCodeBySlug(slug: string): Promise<QRCodeRecord | null> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('qr_codes')
        .select('*')
        .eq('slug', slug)
        .single();

      if (!error && data) {
        return {
          ...data,
          type: data.type || data.qr_type || 'dynamic_url',
          qr_type: data.type || data.qr_type || 'dynamic_url',
          design_config: data.design_config || data.qr_config_json || DEFAULT_STUDIO_CONFIG,
          qr_config_json: data.design_config || data.qr_config_json || DEFAULT_STUDIO_CONFIG
        };
      }
    } catch (err) {
      console.warn('Supabase getQRCodeBySlug error:', err);
    }
  }

  // Fallback to local
  const localList = getLocalQRCodes();
  return localList.find((q) => q.slug === slug) || null;
}

export async function recordScan(qrId: string): Promise<ScanLog> {
  const detected = detectClient();
  const log: ScanLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    qr_id: qrId,
    scanned_at: new Date().toISOString(),
    user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
    device_type: detected.deviceType,
    os: detected.os,
    browser: detected.browser,
    referrer: typeof document !== 'undefined' && document.referrer ? document.referrer : 'Direct Scan',
    country: 'Indonesia',
    city: 'Jakarta'
  };

  // Save to local logs
  const logs = getLocalLogs();
  saveLocalLogs([log, ...logs]);

  // Save to Supabase
  if (isSupabaseConfigured && supabase) {
    try {
      await supabase.from('scan_logs').insert([{
        qr_id: qrId,
        user_agent: log.user_agent,
        device_type: log.device_type,
        os: log.os,
        browser: log.browser,
        referrer: log.referrer,
        country: log.country,
        city: log.city
      }]);
    } catch (err) {
      console.warn('Supabase recordScan error:', err);
    }
  }

  return log;
}

export async function fetchAnalytics(qrId: string): Promise<AnalyticsSummary> {
  let logs: ScanLog[] = [];

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('scan_logs')
        .select('*')
        .eq('qr_id', qrId)
        .order('scanned_at', { ascending: false });

      if (!error && data) {
        logs = data;
      }
    } catch (err) {
      console.warn('Supabase fetchAnalytics error:', err);
    }
  }

  if (logs.length === 0) {
    logs = getLocalLogs().filter((l) => l.qr_id === qrId);
    if (logs.length === 0 && (qrId === 'demo-sample-1' || qrId === 'demo-sample-2')) {
      logs = generateSeedLogs(qrId, qrId === 'demo-sample-1' ? 48 : 26);
    }
  }

  const totalScans = logs.length;
  const uniqueVisitorSet = new Set(logs.map((l) => `${l.os}-${l.browser}-${l.device_type}`));
  const uniqueVisitors = Math.max(1, Math.min(totalScans, Math.round(uniqueVisitorSet.size * 1.5)));

  // Device counts
  const deviceCounts: Record<string, number> = {};
  const osCounts: Record<string, number> = {};
  const browserCounts: Record<string, number> = {};

  logs.forEach((l) => {
    deviceCounts[l.device_type] = (deviceCounts[l.device_type] || 0) + 1;
    osCounts[l.os] = (osCounts[l.os] || 0) + 1;
    browserCounts[l.browser] = (browserCounts[l.browser] || 0) + 1;
  });

  const mobileCount = (deviceCounts['mobile'] || 0) + (deviceCounts['tablet'] || 0);
  const mobilePercentage = totalScans > 0 ? Math.round((mobileCount / totalScans) * 100) : 0;

  // Chart Data: Last 14 days
  const dateMap: Record<string, number> = {};
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const key = `${d.getMonth() + 1}/${d.getDate()}`;
    dateMap[key] = 0;
  }

  logs.forEach((l) => {
    const d = new Date(l.scanned_at);
    const key = `${d.getMonth() + 1}/${d.getDate()}`;
    if (key in dateMap) {
      dateMap[key] += 1;
    }
  });

  const chartData = Object.entries(dateMap).map(([date, scans]) => ({ date, scans }));

  const topDevice = Object.entries(deviceCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Desktop';
  const topOS = Object.entries(osCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Unknown';
  const topBrowser = Object.entries(browserCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Unknown';

  const osBreakdown = Object.entries(osCounts).map(([name, count]) => ({ name, count }));
  const deviceBreakdown = Object.entries(deviceCounts).map(([name, count]) => ({ name, count }));
  const browserBreakdown = Object.entries(browserCounts).map(([name, count]) => ({ name, count }));

  return {
    totalScans,
    uniqueVisitors,
    mobilePercentage,
    topDevice: topDevice.toUpperCase(),
    topOS,
    topBrowser,
    chartData,
    osBreakdown,
    deviceBreakdown,
    browserBreakdown,
    recentLogs: logs.slice(0, 15)
  };
}
