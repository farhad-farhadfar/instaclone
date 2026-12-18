import { describe, expect, it } from 'vitest';
import { hydrateState, serializeState } from '../persistHelpers';
import { attachPersistence } from '../persist';
import { createAppStore } from '../appStore';
import { buildSeedData, DEMO_USER_ID } from '../../lib/seed';
import type { AppData } from '../../lib/types';
import { DATA_VERSION } from '../../lib/types';

const NOW = 1_800_000_000_000;

function fakeDb() {
  const kv = new Map<string, string>();
  const puts: { store: string; value: unknown; key: string }[] = [];
  const db = {
    put: async (store: string, value: unknown, key: string) => {
      puts.push({ store, value, key });
      if (store === 'kv') kv.set(key, value as string);
    },
    get: async (store: string, key: string) => (store === 'kv' ? kv.get(key) : undefined),
  };
  return { db, puts, kv };
}

describe('serializeState', () => {
  it('writes only the data fields (no actions, no functions)', () => {
    const store = createAppStore(buildSeedData(NOW));
    const state = store.getState();
    const json = serializeState(state);
    expect(typeof json).toBe('string');
    const parsed = JSON.parse(json) as Record<string, unknown>;
    expect(parsed.version).toBe(DATA_VERSION);
    expect(parsed.posts).toBeTruthy();
    expect(parsed.users).toBeTruthy();
    expect(parsed).not.toHaveProperty('toggleLike');
    expect(parsed).not.toHaveProperty('signUp');
    expect(Object.values(parsed).every((v) => typeof v !== 'function')).toBe(true);
    const text = json;
    expect(text.includes('function')).toBe(false);
  });
});

describe('hydrateState', () => {
  it('round-trips a snapshot cleanly', () => {
    const store = createAppStore(buildSeedData(NOW));
    store.getState().logInAs(DEMO_USER_ID);
    store.getState().toggleSave('p06');
    store.getState().createPost({ media: ['media:abc'], caption: 'saved one #test' });
    const raw = serializeState(store.getState());
    const data = hydrateState(raw);
    expect(data).toBeTruthy();
    expect(data!.currentUserId).toBe(DEMO_USER_ID);
    expect(data!.sessionUserIds).toEqual([DEMO_USER_ID]);
    expect(data!.saves.u_sara).toContain('p06');
    expect(Object.values(data!.posts).some((p) => p.caption === 'saved one #test')).toBe(true);
    expect(data!.settings).toBeTruthy();
    expect(data!.recentSearches).toEqual([]);
    // A second snapshot of the hydrated data is identical.
    expect(serializeState(data!)).toBe(raw);
  });

  it('rejects missing, corrupt or stale snapshots', () => {
    expect(hydrateState(null)).toBeNull();
    expect(hydrateState('')).toBeNull();
    expect(hydrateState('not json')).toBeNull();
    expect(hydrateState('[]')).toBeNull();
    expect(hydrateState(JSON.stringify({ version: 999 }))).toBeNull();
    const base = JSON.parse(serializeState(buildSeedData(NOW))) as AppData;
    const broken = { ...base, posts: null };
    expect(hydrateState(JSON.stringify(broken))).toBeNull();
    const broken2 = { ...base, storyOrder: 'nope' };
    expect(hydrateState(JSON.stringify(broken2))).toBeNull();
    const broken3 = { ...base, currentUserId: 'u_missing' };
    expect(hydrateState(JSON.stringify(broken3))).toBeNull();
  });

  it('normalises session ids and fills missing settings defaults', () => {
    const base = JSON.parse(serializeState(buildSeedData(NOW))) as Record<string, unknown>;
    const raw = JSON.stringify({
      ...base,
      sessionUserIds: ['u_sara', 'ghost'],
      currentUserId: 'u_ava',
      settings: { theme: 'light' },
    });
    const data = hydrateState(raw);
    expect(data).toBeTruthy();
    expect(data!.sessionUserIds).toEqual(['u_sara']);
    expect(data!.currentUserId).toBe('u_ava');
    expect(data!.settings.theme).toBe('light');
    expect(data!.settings.notifyLikes).toBe(true);
    expect(data!.settings.reduceMotion).toBe(false);
  });
});

describe('attachPersistence', () => {
  it('debounces store writes into a snapshot', async () => {
    const { db, puts, kv } = fakeDb();
    const store = createAppStore(buildSeedData(NOW));
    store.getState().logInAs(DEMO_USER_ID);
    const handle = attachPersistence(store, db as never);
    expect(puts).toHaveLength(0);
    store.getState().toggleSave('p06');
    expect(puts).toHaveLength(0);
    handle.flush();
    expect(puts).toHaveLength(1);
    expect(puts[0].store).toBe('kv');
    expect(puts[0].key).toBe('state');
    const saved = hydrateState(kv.get('state'));
    expect(saved?.saves.u_sara).toContain('p06');
    // Flushing twice without a change doesn't write again.
    handle.flush();
    expect(puts).toHaveLength(1);
    store.getState().toggleSave('p08');
    handle.flush();
    expect(puts).toHaveLength(2);
    handle.dispose();
    // Further changes don't write after dispose.
    store.getState().toggleSave('p01');
    handle.flush();
    expect(puts).toHaveLength(2);
  });

  it('flushes pending changes on dispose', () => {
    const { db, puts } = fakeDb();
    const store = createAppStore(buildSeedData(NOW));
    const handle = attachPersistence(store, db as never);
    store.getState().logInAs(DEMO_USER_ID);
    handle.dispose();
    expect(puts.length).toBeGreaterThanOrEqual(1);
  });
});
