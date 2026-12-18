import { useStore } from 'zustand';
import { createAppStore, type AppStore } from './appStore';
import { buildSeedData } from '../lib/seed';

/** The single app store for the running app (boot hydrates it from IndexedDB). */
export const appStore = createAppStore(buildSeedData());

export function useApp<T>(selector: (state: AppStore) => T): T {
  return useStore(appStore, selector);
}

export function getApp(): AppStore {
  return appStore.getState();
}
