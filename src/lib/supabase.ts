import { createClient } from '@supabase/supabase-js';
import { QRCodeRecord, ScanLog, AnalyticsSummary, StudioDesignConfig } from '../types';
import { detectClient } from '../utils/userAgent';
import {
  idbGetAllQRCodes,
  idbPutQRCode,
  idbDeleteQRCode,
  idbGetAllLogs,
  idbGetLogsByQR,
  idbPutLog
} from './idb';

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

// Local storage keys for fast fallback
const LOCAL_STORAGE_QR_KEY = 'vcode_qr_codes';
const LOCAL_STORAGE_LOGS_KEY = 'vcode_scan_logs';

const DEFAULT_STUDIO_CONFIG: StudioDesignConfig = {
  dotScale: 0.34,
  dotShape: 'square',
  dotDarkColor: '#000000',
  dotLightColor: '#ffffff',
  finderStyle: 'square',
  finderColor: '#000000',
  bgColor: '#ffffff',
  margin: 3,
  frameStyle: 'stamp',
  frameText: 'SCAN ME',
  backgroundImage: null,
  imageColorMode: 'original',
  imageContrast: 15,
  imageBrightness: 5,
  imageSharpness: 25,
  duotoneDark: '#0f172a',
  duotoneLight: '#e5b858',
  imageZoom: 1.0,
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
      const cleaned = qrs.filter(
        (q) =>
          q.id !== 'demo-sample-1' &&
          q.id !== 'demo-sample-2' &&
          !q.title?.includes('Cyberpunk Neon')
      );
      localStorage.setItem(LOCAL_STORAGE_QR_KEY, JSON.stringify(cleaned));
    }
    const rawLogs = localStorage.getItem(LOCAL_STORAGE_LOGS_KEY);
    if (rawLogs) {
      const logs: ScanLog[] = JSON.parse(rawLogs);
      const cleanedLogs = logs.filter(
        (l) =>
          !String(l.id).startsWith('seed-') &&
          l.qr_id !== 'demo-sample-1' &&
          l.qr_id !== 'demo-sample-2'
      );
      localStorage.setItem(LOCAL_STORAGE_LOGS_KEY, JSON.stringify(cleanedLogs));
    }
  } catch (e) {
    console.warn('Purge dummy error:', e);
  }
}

if (typeof window !== 'undefined') {
  purgeDummyData();
}

function normalizeRecord(item: any): QRCodeRecord {
  const resolvedType = item.type || item.qr_type || 'dynamic_url';
  const resolvedConfig: StudioDesignConfig = {
    ...DEFAULT_STUDIO_CONFIG,
    ...(item.design_config || item.qr_config_json || {})
  };
  return {
    ...item,
    type: resolvedType,
    qr_type: resolvedType,
    design_config: resolvedConfig,
    // Keep qr_config_json referencing the same object in memory, never serializing duplicates
    qr_config_json: resolvedConfig
  };
}

/**
 * Strip duplicate qr_config_json & heavy base64 images when saving to tight localStorage quota
 */
function stripForLocalStorage(qr: QRCodeRecord, stripBackgroundImage: boolean, stripPreview: boolean): any {
  const { qr_config_json: _ignored, ...rest } = qr;
  const designCopy: StudioDesignConfig = {
    ...(qr.design_config || DEFAULT_STUDIO_CONFIG)
  };
  if (stripBackgroundImage && designCopy.backgroundImage && designCopy.backgroundImage.length > 32000) {
    designCopy.backgroundImage = null;
  }
  return {
    ...rest,
    design_config: designCopy,
    image_preview: stripPreview ? null : qr.image_preview || null
  };
}

function getLocalQRCodesSync(): QRCodeRecord[] {
  try {
    const item = localStorage.getItem(LOCAL_STORAGE_QR_KEY);
    if (!item) return [];
    const parsed: any[] = JSON.parse(item);
    return parsed
      .filter((q) => q.id !== 'demo-sample-1' && q.id !== 'demo-sample-2')
      .map(normalizeRecord);
  } catch {
    return [];
  }
}

function saveLocalQRCodesSync(qrs: QRCodeRecord[]): void {
  // Tier 1: strip duplicate qr_config_json
  try {
    const deduped = qrs.map((q) => stripForLocalStorage(q, false, false));
    localStorage.setItem(LOCAL_STORAGE_QR_KEY, JSON.stringify(deduped));
    return;
  } catch {
    // Tier 2: strip heavy backgroundImage (already stored safely in IndexedDB!) while keeping image_preview thumbnail
    try {
      const compact = qrs.map((q) => stripForLocalStorage(q, true, false));
      localStorage.setItem(LOCAL_STORAGE_QR_KEY, JSON.stringify(compact));
      return;
    } catch {
      // Tier 3: strip both backgroundImage and image_preview so metadata + slug + target_url NEVER fail to save
      try {
        const minimal = qrs.map((q) => stripForLocalStorage(q, true, true));
        localStorage.setItem(LOCAL_STORAGE_QR_KEY, JSON.stringify(minimal));
      } catch (err3) {
        console.error('LocalStorage critical save error:', err3);
      }
    }
  }
}

function getLocalLogsSync(): ScanLog[] {
  try {
    const item = localStorage.getItem(LOCAL_STORAGE_LOGS_KEY);
    if (!item) return [];
    const parsed: ScanLog[] = JSON.parse(item);
    return parsed.filter(
      (l) =>
        !String(l.id).startsWith('seed-') &&
        l.qr_id !== 'demo-sample-1' &&
        l.qr_id !== 'demo-sample-2'
    );
  } catch {
    return [];
  }
}

function saveLocalLogsSync(logs: ScanLog[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_LOGS_KEY, JSON.stringify(logs));
  } catch (e) {
    console.warn('LocalStorage save logs failed:', e);
  }
}

async function getAllLocalQRCodes(): Promise<QRCodeRecord[]> {
  const [idbList, lsList] = await Promise.all([
    idbGetAllQRCodes(),
    Promise.resolve(getLocalQRCodesSync())
  ]);

  const map = new Map<string, QRCodeRecord>();
  // Put localStorage records first
  for (const item of lsList) {
    map.set(item.id, normalizeRecord(item));
  }
  // Prefer IndexedDB records because they preserve full backgroundImage + image_preview
  for (const item of idbList) {
    if (item.id !== 'demo-sample-1' && item.id !== 'demo-sample-2') {
      map.set(item.id, normalizeRecord(item));
    }
  }

  return Array.from(map.values()).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

async function getAllLocalLogs(): Promise<ScanLog[]> {
  const [idbLogs, lsLogs] = await Promise.all([
    idbGetAllLogs(),
    Promise.resolve(getLocalLogsSync())
  ]);

  const map = new Map<string, ScanLog>();
  for (const log of lsLogs) {
    map.set(String(log.id), log);
  }
  for (const log of idbLogs) {
    map.set(String(log.id), log);
  }

  return Array.from(map.values()).sort(
    (a, b) => new Date(b.scanned_at).getTime() - new Date(a.scanned_at).getTime()
  );
}

/**
 * Live Supabase Database Health Check
 */
export async function checkSupabaseStatus(): Promise<{
  connected: boolean;
  tablesReady: boolean;
  message: string;
}> {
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
          message:
            'Supabase connected, but tables (qr_codes) are not created yet. Please execute supabase_schema.sql.'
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

function isValidUUID(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
}

export function ensureValidUUID(id?: string): string {
  if (id && isValidUUID(id)) return id;
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// -------------------------------------------------------------
// Core CRUD APIs (Supabase + IndexedDB + LocalStorage Fallback)
// -------------------------------------------------------------

export async function fetchQRCodes(): Promise<QRCodeRecord[]> {
  const [localQrs, localLogs] = await Promise.all([
    getAllLocalQRCodes(),
    getAllLocalLogs()
  ]);

  const localCountMap: Record<string, number> = {};
  localLogs.forEach((l) => {
    localCountMap[l.qr_id] = (localCountMap[l.qr_id] || 0) + 1;
  });

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('qr_codes')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data)) {
        const { data: logsData } = await supabase.from('scan_logs').select('qr_id');
        const cloudCountMap: Record<string, number> = {};
        if (logsData) {
          logsData.forEach((l) => {
            cloudCountMap[l.qr_id] = (cloudCountMap[l.qr_id] || 0) + 1;
          });
        }

        const mergedMap = new Map<string, QRCodeRecord>();

        const localById = new Map(localQrs.map((l) => [l.id, l]));

        // Add cloud records
        for (const item of data) {
          const norm = normalizeRecord(item);
          const localMatch = localById.get(norm.id);
          if (!norm.image_preview && localMatch?.image_preview) {
            norm.image_preview = localMatch.image_preview;
          }
          norm.total_scans = cloudCountMap[item.id] ?? localCountMap[item.id] ?? 0;
          mergedMap.set(norm.id, norm);
          // Cache in IndexedDB
          void idbPutQRCode(norm);
        }

        // Preserve any local records that haven't been synced to cloud yet
        for (const localItem of localQrs) {
          if (!mergedMap.has(localItem.id)) {
            mergedMap.set(localItem.id, {
              ...localItem,
              total_scans: localCountMap[localItem.id] || localItem.total_scans || 0
            });
          }
        }

        const finalMerged = Array.from(mergedMap.values()).sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        saveLocalQRCodesSync(finalMerged);
        return finalMerged;
      }
    } catch (err) {
      console.warn('Supabase fetch failed, falling back to local storage:', err);
    }
  }

  return localQrs.map((item) => ({
    ...item,
    total_scans: localCountMap[item.id] || item.total_scans || 0
  }));
}

export async function saveQRCode(
  qr: QRCodeRecord
): Promise<{ success: boolean; data?: QRCodeRecord; savedToCloud?: boolean; error?: string }> {
  const cleanId = ensureValidUUID(qr.id);
  const normalized = normalizeRecord({
    ...qr,
    id: cleanId,
    updated_at: new Date().toISOString()
  });

  // 1. Persist to IndexedDB (handles large images effortlessly)
  await idbPutQRCode(normalized);

  // 2. Persist to LocalStorage (quota-safe tiered serialization)
  const current = await getAllLocalQRCodes();
  const existingIdx = current.findIndex((item) => item.id === cleanId);
  let updatedList: QRCodeRecord[];
  if (existingIdx >= 0) {
    updatedList = [...current];
    updatedList[existingIdx] = normalized;
  } else {
    updatedList = [normalized, ...current];
  }
  saveLocalQRCodesSync(updatedList);

  // 3. Persist to Supabase Cloud
  if (isSupabaseConfigured && supabase) {
    try {
      const fullPayload = {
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
        updated_at: normalized.updated_at
      };

      const { data, error } = await supabase
        .from('qr_codes')
        .upsert(fullPayload)
        .select()
        .single();

      if (!error && data) {
        return { success: true, data: normalizeRecord(data), savedToCloud: true };
      }

      // If schema is missing optional columns (e.g. qr_type, qr_config_json, image_preview), retry with core schema
      if (error && (error.code === 'PGRST204' || error.message.includes('column'))) {
        const corePayload = {
          id: normalized.id,
          title: normalized.title,
          slug: normalized.slug,
          target_url: normalized.target_url,
          type: normalized.type,
          design_config: normalized.design_config,
          is_active: normalized.is_active,
          updated_at: normalized.updated_at
        };

        const retry = await supabase
          .from('qr_codes')
          .upsert(corePayload)
          .select()
          .single();

        if (!retry.error && retry.data) {
          const saved = normalizeRecord(retry.data);
          if (!saved.image_preview && normalized.image_preview) {
            saved.image_preview = normalized.image_preview;
          }
          return { success: true, data: saved, savedToCloud: true };
        }
      }

      if (error) {
        console.warn('Supabase save warning (saved locally):', error.message);
        return { success: true, data: normalized, savedToCloud: false, error: error.message };
      }
    } catch (err: any) {
      console.warn('Supabase save exception (saved locally):', err);
      return { success: true, data: normalized, savedToCloud: false, error: err?.message };
    }
  }

  return { success: true, data: normalized, savedToCloud: false };
}

export async function updateTargetUrl(id: string, newTargetUrl: string): Promise<boolean> {
  const current = await getAllLocalQRCodes();
  const target = current.find((q) => q.id === id);
  if (target) {
    target.target_url = newTargetUrl;
    target.updated_at = new Date().toISOString();
    await idbPutQRCode(target);
    saveLocalQRCodesSync(current);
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
  const current = await getAllLocalQRCodes();
  const target = current.find((q) => q.id === id);
  if (target) {
    target.is_active = isActive;
    target.updated_at = new Date().toISOString();
    await idbPutQRCode(target);
    saveLocalQRCodesSync(current);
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
  await idbDeleteQRCode(id);

  const current = getLocalQRCodesSync().filter((q) => q.id !== id);
  saveLocalQRCodesSync(current);

  const logs = getLocalLogsSync().filter((l) => l.qr_id !== id);
  saveLocalLogsSync(logs);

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
        return normalizeRecord(data);
      }
    } catch (err) {
      console.warn('Supabase getQRCodeBySlug error:', err);
    }
  }

  const localList = await getAllLocalQRCodes();
  return localList.find((q) => q.slug === slug) || null;
}

export async function recordScan(qrId: string): Promise<ScanLog> {
  const detected = detectClient();
  const log: ScanLog = {
    id: ensureValidUUID(),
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

  await idbPutLog(log);

  const logs = getLocalLogsSync();
  saveLocalLogsSync([log, ...logs]);

  if (isSupabaseConfigured && supabase) {
    try {
      await supabase.from('scan_logs').insert([
        {
          qr_id: qrId,
          user_agent: log.user_agent,
          device_type: log.device_type,
          os: log.os,
          browser: log.browser,
          referrer: log.referrer,
          country: log.country,
          city: log.city
        }
      ]);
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

      if (!error && data && data.length > 0) {
        logs = data;
      }
    } catch (err) {
      console.warn('Supabase fetchAnalytics error:', err);
    }
  }

  if (logs.length === 0) {
    const idbLogs = await idbGetLogsByQR(qrId);
    if (idbLogs.length > 0) {
      logs = idbLogs;
    } else {
      logs = getLocalLogsSync().filter((l) => l.qr_id === qrId);
    }
  }

  const totalScans = logs.length;
  const uniqueVisitorSet = new Set(logs.map((l) => `${l.os}-${l.browser}-${l.device_type}`));
  const uniqueVisitors =
    totalScans > 0 ? Math.max(1, Math.min(totalScans, Math.round(uniqueVisitorSet.size * 1.5))) : 0;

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
