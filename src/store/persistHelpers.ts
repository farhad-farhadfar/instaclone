import type { AppData } from '../lib/types';
import { defaultSettings } from '../lib/seed';
import { DATA_VERSION } from '../lib/types';

export const PERSIST_KEYS = [
  'version',
  'users',
  'posts',
  'comments',
  'commentsByPost',
  'stories',
  'storyOrder',
  'highlights',
  'notifications',
  'chats',
  'chatOrder',
  'messages',
  'messagesByChat',
  'notes',
  'follows',
  'followRequests',
  'saves',
  'sessionUserIds',
  'currentUserId',
  'settings',
  'recentSearches',
  'seededAt',
  'updatedAt',
] as const;

/** Serializes only the data fields (no actions) into a JSON snapshot. */
export function serializeState(state: AppData): string {
  const out: Record<string, unknown> = {};
  for (const key of PERSIST_KEYS) {
    out[key] = state[key];
  }
  return JSON.stringify(out);
}

const OBJECT_KEYS = [
  'users',
  'posts',
  'comments',
  'commentsByPost',
  'stories',
  'chats',
  'messages',
  'messagesByChat',
  'notes',
  'follows',
  'followRequests',
  'saves',
] as const;

const ARRAY_KEYS = ['storyOrder', 'highlights', 'notifications', 'chatOrder', 'sessionUserIds', 'recentSearches'] as const;

/** Validates and normalizes a persisted snapshot. Returns null when the data is unusable. */
export function hydrateState(raw: string | null | undefined): AppData | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<AppData> | null;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    if (parsed.version !== DATA_VERSION) return null;
    for (const key of OBJECT_KEYS) {
      const v = parsed[key];
      if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
    }
    for (const key of ARRAY_KEYS) {
      if (!Array.isArray(parsed[key])) return null;
    }
    if (parsed.currentUserId !== null && typeof parsed.currentUserId !== 'string') return null;
    if (parsed.currentUserId && !parsed.users?.[parsed.currentUserId]) return null;
    const sessionUserIds = (parsed.sessionUserIds ?? []).filter((id) => Boolean(parsed.users?.[id]));
    const currentUserId = parsed.currentUserId && parsed.users?.[parsed.currentUserId] ? parsed.currentUserId : null;
    return {
      version: DATA_VERSION,
      users: parsed.users!,
      posts: parsed.posts!,
      comments: parsed.comments!,
      commentsByPost: parsed.commentsByPost!,
      stories: parsed.stories!,
      storyOrder: parsed.storyOrder!,
      highlights: parsed.highlights!,
      notifications: parsed.notifications!,
      chats: parsed.chats!,
      chatOrder: parsed.chatOrder!,
      messages: parsed.messages!,
      messagesByChat: parsed.messagesByChat!,
      notes: parsed.notes!,
      follows: parsed.follows!,
      followRequests: parsed.followRequests!,
      saves: parsed.saves!,
      sessionUserIds,
      currentUserId,
      settings: { ...defaultSettings(), ...(parsed.settings ?? {}) },
      recentSearches: (parsed.recentSearches ?? []).filter((x): x is string => typeof x === 'string'),
      seededAt: typeof parsed.seededAt === 'number' ? parsed.seededAt : Date.now(),
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return null;
  }
}
