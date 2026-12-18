import { create } from 'zustand';
import type { ID, MusicTrack } from '../lib/types';

export type Modal =
  | { type: 'comments'; postId: ID }
  | { type: 'share'; postId: ID }
  | { type: 'options'; postId: ID }
  | { type: 'editCaption'; postId: ID }
  | { type: 'storyViewer'; userId: ID; highlightId?: ID; storyId?: ID }
  | { type: 'createStory' }
  | { type: 'storyViewers'; storyId: ID }
  | { type: 'newHighlight' }
  | { type: 'confirm'; title: string; message?: string; confirmLabel?: string; danger?: boolean; onConfirm: () => void }
  | { type: 'accounts' }
  | { type: 'newMessage' }
  | { type: 'note' }
  | { type: 'location'; current?: string; onPick: (location: string) => void }
  | { type: 'music'; current?: string; onPick: (music: MusicTrack) => void };

export type CreateTab = 'post' | 'story' | 'reel';
export type AuthView = 'onboarding' | 'login' | 'signup';

export interface Toast {
  id: number;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: 'check' | 'heart' | 'info';
}

interface UiState {
  modals: Modal[];
  toast: Toast | null;
  hiddenPostIds: ID[];
  creating: { tab: CreateTab } | null;
  openCreate: (tab?: CreateTab) => void;
  closeCreate: () => void;
  hidePost: (postId: ID) => void;
  authView: AuthView;
  setAuthView: (view: AuthView) => void;
  openModal: (modal: Modal) => void;
  closeModal: () => void;
  closeAllModals: () => void;
  showToast: (message: string, opts?: { actionLabel?: string; onAction?: () => void; icon?: Toast['icon'] }) => void;
  dismissToast: (id?: number) => void;
}

let toastSeq = 0;
let toastTimer: ReturnType<typeof setTimeout> | null = null;

function initialAuthView(): AuthView {
  try {
    if (typeof localStorage !== 'undefined' && localStorage.getItem('instaclone:onboarded') === '1') return 'login';
  } catch {
    // ignore storage errors
  }
  return 'onboarding';
}

export function markOnboarded(): void {
  try {
    localStorage.setItem('instaclone:onboarded', '1');
  } catch {
    // ignore storage errors
  }
}

export const useUi = create<UiState>((set, get) => ({
  modals: [],
  toast: null,
  hiddenPostIds: [],
  creating: null,
  openCreate: (tab = 'post') => set({ creating: { tab } }),
  closeCreate: () => set({ creating: null }),
  hidePost: (postId) => set((s) => (s.hiddenPostIds.includes(postId) ? s : { hiddenPostIds: [...s.hiddenPostIds, postId] })),
  authView: initialAuthView(),
  setAuthView: (view) => set({ authView: view }),
  openModal: (modal) => set((s) => ({ modals: [...s.modals, modal] })),
  closeModal: () => set((s) => ({ modals: s.modals.slice(0, -1) })),
  closeAllModals: () => set({ modals: [] }),
  showToast: (message, opts) => {
    if (toastTimer) clearTimeout(toastTimer);
    toastSeq += 1;
    const toast: Toast = {
      id: toastSeq,
      message,
      actionLabel: opts?.actionLabel,
      onAction: opts?.onAction,
      icon: opts?.icon,
    };
    set({ toast });
    toastTimer = setTimeout(() => {
      const current = get().toast;
      if (current && current.id === toast.id) set({ toast: null });
      toastTimer = null;
    }, 2600);
  },
  dismissToast: (id) => {
    const current = get().toast;
    if (!current) return;
    if (id !== undefined && current.id !== id) return;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = null;
    set({ toast: null });
  },
}));

export function openModal(modal: Modal): void {
  useUi.getState().openModal(modal);
}

export function closeModal(): void {
  useUi.getState().closeModal();
}

export function toast(message: string, opts?: { actionLabel?: string; onAction?: () => void; icon?: Toast['icon'] }): void {
  useUi.getState().showToast(message, opts);
}

export function openCreate(tab: CreateTab = 'post'): void {
  useUi.getState().openCreate(tab);
}
