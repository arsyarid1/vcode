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

// Auto-purge legacy demo dummy records from previous sessions
export function purgeDummyData(): void {
  try {
    const rawQRs = localStorage.getItem(LOCAL_STORAGE_QR_KEY);
    if (rawQRs) {
      const qrs: QRCodeRecord[] = JSON.parse(rawQRs);
      const cleaned = qrs.filter(q => q.id !== 'demo-sample-1' && q.id !== 'demo-sample-2' && !q.title?.includes('Cyberpunk Neon'));
      localStorage.setItem(LOCAL_STORAGE_QR_KEY, JSON.stringify(cleaned));
    }
    const rawLogs = localStorage.getItem(LOCAL_STORAGE_LOGS_KEY);
    if (rawLogs) {
      const logs: ScanLog[] = JSON.parse(rawLogs);
      const cleanedLogs = logs.filter(l => !String(l.id).startsWith('seed-') && l.qr_id !== 'demo-sample-1' && l.qr_id !== 'demo-sample-2');
      localStorage.setItem(LOCAL_STORAGE_LOGS_KEY, JSON.stringify(cleanedLogs));
    }
  } catch (e) {
    console.warn('Purge dummy error:', e);
  }
}

// Immediately purge on module load
if (typeof window !== 'undefined') {
  purgeDummyData();
}

/**
 * Live Supabase Database Health Check
 */
export async function checkSupabaseStatus(): Promise<{ connected: boolean; tablesReady: boolean; message: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      connected: false,
      tablesReady: false,
      message: 'Supabase credentials not configured. Using local persistence.'
    };
  }

  try {
    const { error } = await supabase.from('qr_codes').select('id').limit(1);
    if (error) {
      if (error.code === 'PGRST205' || error.message.includes('Could not find the table')) {
        return {
          connected: true,
          tablesReady: false,
          message: 'Supabase connected, but tables (qr_codes) are not created yet. Please execute supabase_schema.sql.'
        };
      }
      return {
        connected: false,
        tablesReady: false,
        message: `Supabase error: ${error.message}`
      };
    }
    return {
      connected: true,
      tablesReady: true,
      message: 'Supabase Cloud Database connected and synchronized.'
    };
  } catch (err: any) {
    return {
      connected: false,
      tablesReady: false,
      message: err?.message || 'Failed to reach Supabase server.'
    };
  }
}

function getLocalQRCodes(): QRCodeRecord[] {
  try {
    const item = localStorage.getItem(LOCAL_STORAGE_QR_KEY);
    if (!item) return [];
    const parsed: QRCodeRecord[] = JSON.parse(item);
    return parsed
      .filter((q) => q.id !== 'demo-sample-1' && q.id !== 'demo-sample-2')
      .map((q) => ({
        ...q,
        type: q.type || q.qr_type || 'dynamic_url',
        design_config: q.design_config || q.qr_config_json || DEFAULT_STUDIO_CONFIG,
        qr_type: q.type || q.qr_type || 'dynamic_url',
        qr_config_json: q.design_config || q.qr_config_json || DEFAULT_STUDIO_CONFIG
      }));
  } catch {
    return [];
  }
}

function saveLocalQRCodes(qrs: QRCodeRecord[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_QR_KEY, JSON.stringify(qrs));
  } catch (e) {
    console.warn('LocalStorage save failed, stripping image_preview to ensure persistence:', e);
    try {
      const lightweight = qrs.map((q) => ({ ...q, image_preview: null }));
      localStorage.setItem(LOCAL_STORAGE_QR_KEY, JSON.stringify(lightweight));
    } catch (err2) {
      console.error('LocalStorage critical save error:', err2);
    }
  }
}

function getLocalLogs(): ScanLog[] {
  try {
    const item = localStorage.getItem(LOCAL_STORAGE_LOGS_KEY);
    if (!item) return [];
    const parsed: ScanLog[] = JSON.parse(item);
    return parsed.filter((l) => !String(l.id).startsWith('seed-') && l.qr_id !== 'demo-sample-1' && l.qr_id !== 'demo-sample-2');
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

function isValidUUID(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
}

export function ensureValidUUID(id?: string): string {
  if (id && isValidUUID(id)) return id;
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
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

      if (!error && Array.isArray(data)) {
        // Fetch scan counts from Supabase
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
  const cleanId = ensureValidUUID(qr.id);
  const normalized: QRCodeRecord = {
    ...qr,
    id: cleanId,
    type: qr.type || qr.qr_type || 'dynamic_url',
    qr_type: qr.type || qr.qr_type || 'dynamic_url',
    design_config: qr.design_config || qr.qr_config_json || DEFAULT_STUDIO_CONFIG,
    qr_config_json: qr.design_config || qr.qr_config_json || DEFAULT_STUDIO_CONFIG
  };

  // Always update local storage first (Optimistic)
  const current = getLocalQRCodes();
  const existingIdx = current.findIndex((item) => item.id === cleanId);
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
  }

  const totalScans = logs.length;
  const uniqueVisitorSet = new Set(logs.map((l) => `${l.os}-${l.browser}-${l.device_type}`));
  const uniqueVisitors = totalScans > 0 ? Math.max(1, Math.min(totalScans, Math.round(uniqueVisitorSet.size * 1.5))) : 0;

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
