import { openDB, type IDBPDatabase } from 'idb';
import { serializeState } from './persistHelpers';
import type { AppData } from '../lib/types';
import type { AppStoreApi } from './appStore';

export const DB_NAME = 'instaclone-db';
export const DB_VERSION = 1;
export const KV_STORE = 'kv';
export const MEDIA_STORE = 'media';
export const STATE_KEY = 'state';
export const DEBOUNCE_MS = 250;

export interface AppDb {
  db: IDBPDatabase;
}

export async function openAppDb(): Promise<IDBPDatabase | null> {
  if (typeof indexedDB === 'undefined') return null;
  try {
    return await openDB(DB_NAME, DB_VERSION, {
      upgrade(database) {
        if (!database.objectStoreNames.contains(KV_STORE)) database.createObjectStore(KV_STORE);
        if (!database.objectStoreNames.contains(MEDIA_STORE)) database.createObjectStore(MEDIA_STORE);
      },
    });
  } catch {
    return null;
  }
}

export async function loadSnapshot(db: IDBPDatabase): Promise<string | null> {
  try {
    const raw = await db.get(KV_STORE, STATE_KEY);
    return typeof raw === 'string' ? raw : null;
  } catch {
    return null;
  }
}

export async function saveSnapshot(db: IDBPDatabase, state: AppData): Promise<void> {
  try {
    await db.put(KV_STORE, serializeState(state), STATE_KEY);
  } catch {
    // Storage is best-effort; the in-memory store keeps working.
  }
}

export async function putMediaBlob(db: IDBPDatabase | null, id: string, blob: Blob): Promise<void> {
  if (!db) return;
  try {
    await db.put(MEDIA_STORE, blob, id);
  } catch {
    // ignore quota errors on the blob; the session still holds the object URL.
  }
}

export async function getAllMediaBlobs(db: IDBPDatabase): Promise<Record<string, Blob>> {
  const out: Record<string, Blob> = {};
  try {
    const keys = await db.getAllKeys(MEDIA_STORE);
    for (const key of keys) {
      const blob = await db.get(MEDIA_STORE, key);
      if (blob instanceof Blob) out[String(key)] = blob;
    }
  } catch {
    // ignore and return what we have
  }
  return out;
}

export async function clearMedia(db: IDBPDatabase): Promise<void> {
  try {
    await db.clear(MEDIA_STORE);
  } catch {
    // ignore
  }
}

export async function deleteMediaBlob(db: IDBPDatabase | null, id: string): Promise<void> {
  if (!db) return;
  try {
    await db.delete(MEDIA_STORE, id);
  } catch {
    // ignore
  }
}

export async function estimateUsage(db: IDBPDatabase | null): Promise<{ usage: number; quota: number } | null> {
  try {
    if (navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      return { usage: est.usage ?? 0, quota: est.quota ?? 0 };
    }
  } catch {
    // fall through
  }
  if (!db) return null;
  try {
    const keys = await db.getAllKeys(MEDIA_STORE);
    let total = 0;
    for (const key of keys) {
      const blob = await db.get(MEDIA_STORE, key);
      if (blob instanceof Blob) total += blob.size;
    }
    return { usage: total, quota: 0 };
  } catch {
    return null;
  }
}

export interface PersistenceHandle {
  flush: () => void;
  dispose: () => void;
}

/**
 * Subscribes to store updates and writes a debounced JSON snapshot to IndexedDB.
 * Also flushes when the app is hidden or closed so nothing is lost on Android.
 */
export function attachPersistence(store: AppStoreApi, db: IDBPDatabase): PersistenceHandle {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let lastSaved = serializeState(store.getState());
  let disposed = false;

  const flush = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    if (disposed) return;
    const state = store.getState();
    const json = serializeState(state);
    if (json === lastSaved) return;
    lastSaved = json;
    void db.put(KV_STORE, json, STATE_KEY).catch(() => {});
  };

  const schedule = () => {
    if (disposed) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(flush, DEBOUNCE_MS);
  };

  const unsubscribe = store.subscribe(() => {
    schedule();
  });

  const onHide = () => flush();
  const onVisibility = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') flush();
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', onHide);
    window.addEventListener('blur', onHide);
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibility);
  }

  return {
    flush,
    dispose: () => {
      flush();
      disposed = true;
      unsubscribe();
      if (typeof window !== 'undefined') {
        window.removeEventListener('pagehide', onHide);
        window.removeEventListener('blur', onHide);
      }
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibility);
      }
    },
  };
}
