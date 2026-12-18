import { create } from 'zustand';
import type { ID, MusicTrack } from '../lib/types';

export type Tab = 'home' | 'explore' | 'reels' | 'profile';

export type Screen =
  | { name: 'home' }
  | { name: 'explore' }
  | { name: 'reels' }
  | { name: 'profile'; userId?: ID }
  | { name: 'post'; postId: ID }
  | { name: 'search' }
  | { name: 'hashtag'; tag: string }
  | { name: 'activity' }
  | { name: 'messages' }
  | { name: 'chat'; chatId: ID }
  | { name: 'editProfile' }
  | { name: 'settings' }
  | { name: 'followers'; userId: ID; tab: 'followers' | 'following' }
  | { name: 'saved' };

const HISTORY_KEY = '__instaNav';

const SCREEN_NAMES = new Set([
  'home',
  'explore',
  'reels',
  'profile',
  'post',
  'search',
  'hashtag',
  'activity',
  'messages',
  'chat',
  'editProfile',
  'settings',
  'followers',
  'saved',
]);

function isTab(v: unknown): v is Tab {
  return v === 'home' || v === 'explore' || v === 'reels' || v === 'profile';
}

function isScreen(v: unknown): v is Screen {
  if (!v || typeof v !== 'object') return false;
  const name = (v as { name?: unknown }).name;
  return typeof name === 'string' && SCREEN_NAMES.has(name);
}

export function rootScreen(tab: Tab): Screen {
  switch (tab) {
    case 'explore':
      return { name: 'explore' };
    case 'reels':
      return { name: 'reels' };
    case 'profile':
      return { name: 'profile' };
    default:
      return { name: 'home' };
  }
}

export function screenKey(screen: Screen): string {
  switch (screen.name) {
    case 'profile':
      return `profile:${screen.userId ?? 'me'}`;
    case 'post':
      return `post:${screen.postId}`;
    case 'hashtag':
      return `hashtag:${screen.tag}`;
    case 'chat':
      return `chat:${screen.chatId}`;
    case 'followers':
      return `followers:${screen.userId}:${screen.tab}`;
    default:
      return screen.name;
  }
}

interface HistoryNav {
  tab: Tab;
  stack: Screen[];
}

function writeHistory(nav: HistoryNav, mode: 'push' | 'replace'): void {
  if (typeof window === 'undefined') return;
  try {
    const prev = window.history.state && typeof window.history.state === 'object' ? window.history.state : {};
    const state = { ...prev, [HISTORY_KEY]: nav };
    if (mode === 'push') window.history.pushState(state, '');
    else window.history.replaceState(state, '');
  } catch {
    // history can be unavailable in sandboxed frames; navigation still works in memory.
  }
}

function readHistory(): HistoryNav | null {
  if (typeof window === 'undefined') return null;
  try {
    const st = window.history.state as Record<string, unknown> | null;
    const nav = st?.[HISTORY_KEY] as { tab?: unknown; stack?: unknown } | undefined;
    if (!nav || !isTab(nav.tab) || !Array.isArray(nav.stack)) return null;
    const stack = nav.stack.filter(isScreen);
    if (stack.length === 0) return null;
    return { tab: nav.tab, stack };
  } catch {
    return null;
  }
}

interface NavState {
  tab: Tab;
  stack: Screen[];
  init: () => void;
  push: (screen: Screen) => void;
  pop: () => void;
  replace: (screen: Screen) => void;
  switchTab: (tab: Tab) => void;
  reset: () => void;
  goBack: () => boolean;
}

let listening = false;

export const useNav = create<NavState>((set, get) => ({
  tab: 'home',
  stack: [{ name: 'home' }],

  init: () => {
    const existing = readHistory();
    if (existing) {
      set({ tab: existing.tab, stack: existing.stack });
    } else {
      const home: HistoryNav = { tab: 'home', stack: [{ name: 'home' }] };
      writeHistory(home, 'replace');
      set(home);
    }
    if (!listening && typeof window !== 'undefined') {
      listening = true;
      window.addEventListener('popstate', () => {
        const nav = readHistory();
        if (nav) set({ tab: nav.tab, stack: nav.stack });
        else set({ tab: 'home', stack: [{ name: 'home' }] });
      });
    }
  },

  push: (screen) => {
    const { tab, stack } = get();
    const next = [...stack, screen];
    writeHistory({ tab, stack: next }, 'push');
    set({ stack: next });
  },

  pop: () => {
    const { tab, stack } = get();
    if (stack.length <= 1) return;
    const next = stack.slice(0, -1);
    set({ stack: next });
    if (typeof window !== 'undefined' && typeof window.history.back === 'function') {
      try {
        window.history.back();
      } catch {
        // ignore
      }
    } else {
      writeHistory({ tab, stack: next }, 'replace');
    }
  },

  replace: (screen) => {
    const { tab, stack } = get();
    const next = [...stack.slice(0, Math.max(1, stack.length - 1)), screen];
    writeHistory({ tab, stack: next }, 'replace');
    set({ stack: next });
  },

  switchTab: (tab) => {
    const next = { tab, stack: [rootScreen(tab)] };
    writeHistory(next, 'replace');
    set(next);
  },

  reset: () => {
    const next = { tab: 'home' as Tab, stack: [{ name: 'home' } as Screen] };
    writeHistory(next, 'replace');
    set(next);
  },

  goBack: () => {
    const { tab, stack } = get();
    if (stack.length > 1) {
      get().pop();
      return true;
    }
    if (tab !== 'home') {
      get().switchTab('home');
      return true;
    }
    return false;
  },
}));

export function goBack(): boolean {
  return useNav.getState().goBack();
}

export function pushScreen(screen: Screen): void {
  useNav.getState().push(screen);
}

export function openUser(userId?: ID): void {
  useNav.getState().push({ name: 'profile', userId });
}

export function openPost(postId: ID): void {
  useNav.getState().push({ name: 'post', postId });
}

export function openChat(chatId: ID): void {
  useNav.getState().push({ name: 'chat', chatId });
}

export function openHashtag(tag: string): void {
  useNav.getState().push({ name: 'hashtag', tag });
}

export type { MusicTrack };
