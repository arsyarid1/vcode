import { QRCodeRecord, ScanLog } from '../types';

const DB_NAME = 'vcode_studio_db';
const DB_VERSION = 1;
const STORE_QR = 'qr_codes';
const STORE_LOGS = 'scan_logs';

function openDB(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(STORE_QR)) {
          db.createObjectStore(STORE_QR, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_LOGS)) {
          const logStore = db.createObjectStore(STORE_LOGS, { keyPath: 'id' });
          logStore.createIndex('qr_id', 'qr_id', { unique: false });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        console.warn('IndexedDB open error:', request.error);
        resolve(null);
      };
    } catch (err) {
      console.warn('IndexedDB unavailable:', err);
      resolve(null);
    }
  });
}

export async function idbGetAllQRCodes(): Promise<QRCodeRecord[]> {
  const db = await openDB();
  if (!db) return [];

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_QR, 'readonly');
      const store = tx.objectStore(STORE_QR);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as QRCodeRecord[]) || [];
        items.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        resolve(items);
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

export async function idbPutQRCode(qr: QRCodeRecord): Promise<boolean> {
  const db = await openDB();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_QR, 'readwrite');
      const store = tx.objectStore(STORE_QR);
      store.put(qr);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function idbDeleteQRCode(id: string): Promise<boolean> {
  const db = await openDB();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction([STORE_QR, STORE_LOGS], 'readwrite');
      tx.objectStore(STORE_QR).delete(id);

      const logStore = tx.objectStore(STORE_LOGS);
      const req = logStore.getAll();
      req.onsuccess = () => {
        const logs = (req.result as ScanLog[]) || [];
        logs.filter((l) => l.qr_id === id && l.id !== undefined).forEach((l) => {
          logStore.delete(l.id as IDBValidKey);
        });
      };

      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function idbGetLogsByQR(qrId: string): Promise<ScanLog[]> {
  const db = await openDB();
  if (!db) return [];

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_LOGS, 'readonly');
      const store = tx.objectStore(STORE_LOGS);
      const index = store.index('qr_id');
      const req = index.getAll(qrId);
      req.onsuccess = () => {
        const logs = (req.result as ScanLog[]) || [];
        logs.sort((a, b) => new Date(b.scanned_at).getTime() - new Date(a.scanned_at).getTime());
        resolve(logs);
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

export async function idbGetAllLogs(): Promise<ScanLog[]> {
  const db = await openDB();
  if (!db) return [];

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_LOGS, 'readonly');
      const store = tx.objectStore(STORE_LOGS);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as ScanLog[]) || []);
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

export async function idbPutLog(log: ScanLog): Promise<boolean> {
  const db = await openDB();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_LOGS, 'readwrite');
      tx.objectStore(STORE_LOGS).put(log);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}
