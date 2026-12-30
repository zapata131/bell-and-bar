import type { AppState } from './types';

export const LEGACY_STORAGE_KEY = 'bellbar.v1';
const DB_NAME = 'bellbar-db';
const DB_VERSION = 1;
const STORE_NAME = 'kv';
const STATE_KEY = 'bellbar.v1';

/**
 * StorageAdapter abstraction for offline-first persistence.
 * Implementations can wrap IndexedDB with optional cloud sync
 * (e.g., Supabase, Firebase, or a custom backend) without changing app logic.
 */
export interface StorageAdapter {
  readonly backend: 'indexeddb' | 'localstorage';
  load(): Promise<AppState | null>;
  save(state: AppState): Promise<void>;
  clear(): Promise<void>;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

function idbGet<T>(db: IDBDatabase, key: string): Promise<T | null> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(key);
    req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB read failed'));
  });
}

function idbSet<T>(db: IDBDatabase, key: string, value: T): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB write failed'));
  });
}

function idbDelete(db: IDBDatabase, key: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB delete failed'));
  });
}

function readLegacyLocalStorage(): AppState | null {
  try {
    const raw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AppState;
  } catch {
    return null;
  }
}

function writeLegacyLocalStorage(state: AppState): void {
  localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(state));
}

class OfflineStorage implements StorageAdapter {
  backend: 'indexeddb' | 'localstorage' = 'indexeddb';
  private dbPromise: Promise<IDBDatabase> | null = null;
  private writeQueue: Promise<void> = Promise.resolve();

  private getDB(): Promise<IDBDatabase> {
    if (!this.dbPromise) {
      this.dbPromise = openDB();
    }
    return this.dbPromise;
  }

  async load(): Promise<AppState | null> {
    try {
      const db = await this.getDB();
      this.backend = 'indexeddb';
      const existing = await idbGet<AppState>(db, STATE_KEY);
      if (existing) return existing;

      // Seamless one-time migration from legacy localStorage ('bellbar.v1')
      const legacy = readLegacyLocalStorage();
      if (legacy) {
        await idbSet(db, STATE_KEY, legacy);
        return legacy;
      }
      return null;
    } catch {
      this.backend = 'localstorage';
      return readLegacyLocalStorage();
    }
  }

  save(state: AppState): Promise<void> {
    // Snapshot state immediately so queued writes capture the exact state at call time
    const snapshot = structuredClone(state);
    this.writeQueue = this.writeQueue
      .catch(() => {})
      .then(async () => {
        if (this.backend === 'indexeddb') {
          try {
            const db = await this.getDB();
            await idbSet(db, STATE_KEY, snapshot);
            return;
          } catch {
            this.backend = 'localstorage';
          }
        }
        writeLegacyLocalStorage(snapshot);
      });
    return this.writeQueue;
  }

  async clear(): Promise<void> {
    try {
      const db = await this.getDB();
      await idbDelete(db, STATE_KEY);
    } catch {
      // ignore
    }
    try {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  flush(): Promise<void> {
    return this.writeQueue;
  }
}

export const storage = new OfflineStorage();
