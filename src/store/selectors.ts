import { EXPLORE_CATEGORIES, HASHTAG_DESCRIPTIONS } from '../lib/presets';
import {
  NOTE_TTL_MS,
  STORY_TTL_MS,
  type AppData,
  type Chat,
  type Comment,
  type Highlight,
  type ID,
  type Message,
  type NotificationItem,
  type Post,
  type Settings,
  type Story,
  type User,
} from '../lib/types';

export function isFollowing(state: AppData, followerId: ID | null | undefined, targetId: ID): boolean {
  if (!followerId) return false;
  return (state.follows[followerId] ?? []).includes(targetId);
}

export function hasRequested(state: AppData, targetId: ID, requesterId: ID | null | undefined): boolean {
  if (!requesterId) return false;
  return (state.followRequests[targetId] ?? []).includes(requesterId);
}

export function followStatus(state: AppData, viewerId: ID | null | undefined, targetId: ID): 'following' | 'requested' | 'none' {
  if (isFollowing(state, viewerId, targetId)) return 'following';
  if (hasRequested(state, targetId, viewerId)) return 'requested';
  return 'none';
}

export function likeCount(post: Post): number {
  return post.likes.length + (post.likeBoost ?? 0);
}

export function followerCount(state: AppData, userId: ID): number {
  let count = state.users[userId]?.followerBoost ?? 0;
  for (const list of Object.values(state.follows)) {
    if (list.includes(userId)) count += 1;
  }
  return count;
}

export function followingCount(state: AppData, userId: ID): number {
  return (state.follows[userId] ?? []).length;
}

export function canSeePosts(state: AppData, viewerId: ID | null | undefined, authorId: ID): boolean {
  const author = state.users[authorId];
  if (!author) return false;
  if (!author.isPrivate) return true;
  if (!viewerId) return false;
  if (viewerId === authorId) return true;
  return isFollowing(state, viewerId, authorId);
}

export function postCount(state: AppData, userId: ID, includeArchived = false): number {
  let n = 0;
  for (const p of Object.values(state.posts)) {
    if (p.userId === userId && (includeArchived || !p.archived)) n += 1;
  }
  return n;
}

export function commentCount(state: AppData, postId: ID): number {
  return (state.commentsByPost[postId] ?? []).length;
}

export function postComments(state: AppData, postId: ID): Comment[] {
  return (state.commentsByPost[postId] ?? [])
    .map((id) => state.comments[id])
    .filter((c): c is Comment => Boolean(c))
    .sort((a, b) => a.createdAt - b.createdAt);
}

export function activeStories(state: AppData, userId: ID, now: number = Date.now()): Story[] {
  const out: Story[] = [];
  for (const id of state.storyOrder) {
    const s = state.stories[id];
    if (!s || s.userId !== userId) continue;
    if (now - s.createdAt >= STORY_TTL_MS) continue;
    out.push(s);
  }
  return out.sort((a, b) => a.createdAt - b.createdAt);
}

export interface StoryBarItem {
  userId: ID;
  stories: Story[];
  unseen: boolean;
  isSelf: boolean;
}

export function storiesForBar(state: AppData, viewerId: ID, now: number = Date.now()): StoryBarItem[] {
  const byUser = new Map<ID, Story[]>();
  for (const id of state.storyOrder) {
    const s = state.stories[id];
    if (!s) continue;
    if (now - s.createdAt >= STORY_TTL_MS) continue;
    if (s.userId !== viewerId && !canSeePosts(state, viewerId, s.userId)) continue;
    const list = byUser.get(s.userId) ?? [];
    list.push(s);
    byUser.set(s.userId, list);
  }
  const items: StoryBarItem[] = [];
  for (const [userId, list] of byUser) {
    list.sort((a, b) => a.createdAt - b.createdAt);
    const isSelf = userId === viewerId;
    const unseen = isSelf ? true : list.some((s) => !s.viewers.includes(viewerId));
    items.push({ userId, stories: list, unseen, isSelf });
  }
  items.sort((a, b) => {
    if (a.isSelf !== b.isSelf) return a.isSelf ? -1 : 1;
    if (a.unseen !== b.unseen) return a.unseen ? -1 : 1;
    const aLast = a.stories[a.stories.length - 1]?.createdAt ?? 0;
    const bLast = b.stories[b.stories.length - 1]?.createdAt ?? 0;
    return bLast - aLast;
  });
  return items;
}

export function feedPosts(state: AppData): Post[] {
  const viewerId = state.currentUserId;
  if (!viewerId) return [];
  const following = state.follows[viewerId] ?? [];
  const list = Object.values(state.posts).filter(
    (p) =>
      p.kind === 'photo' &&
      !p.archived &&
      (p.userId === viewerId || following.includes(p.userId)) &&
      canSeePosts(state, viewerId, p.userId),
  );
  list.sort((a, b) => {
    const aPinned = a.userId === viewerId && a.pinned ? 1 : 0;
    const bPinned = b.userId === viewerId && b.pinned ? 1 : 0;
    if (aPinned !== bPinned) return bPinned - aPinned;
    return b.createdAt - a.createdAt;
  });
  return list;
}

export function explorePosts(state: AppData, categoryId: string): Post[] {
  const viewerId = state.currentUserId;
  const cat = EXPLORE_CATEGORIES.find((c) => c.id === categoryId) ?? EXPLORE_CATEGORIES[0];
  const list = Object.values(state.posts).filter(
    (p) =>
      !p.archived &&
      canSeePosts(state, viewerId, p.userId) &&
      (cat.tags.length === 0 || p.hashtags.some((t) => cat.tags.includes(t))),
  );
  if (cat.id === 'trending') list.sort((a, b) => likeCount(b) - likeCount(a));
  else list.sort((a, b) => b.createdAt - a.createdAt);
  return list;
}

export function reelsFeed(state: AppData): Post[] {
  const viewerId = state.currentUserId;
  return Object.values(state.posts)
    .filter((p) => p.kind === 'reel' && !p.archived && canSeePosts(state, viewerId, p.userId))
    .sort((a, b) => b.createdAt - a.createdAt);
}

export interface UserPostsOptions {
  kind?: 'photo' | 'reel' | 'all';
  archived?: boolean;
}

export function userPosts(state: AppData, userId: ID, opts: UserPostsOptions = {}): Post[] {
  const kind = opts.kind ?? 'photo';
  const list = Object.values(state.posts).filter(
    (p) =>
      p.userId === userId &&
      Boolean(p.archived) === Boolean(opts.archived) &&
      (kind === 'all' || p.kind === kind),
  );
  list.sort((a, b) => {
    const aPinned = a.pinned ? 1 : 0;
    const bPinned = b.pinned ? 1 : 0;
    if (aPinned !== bPinned) return bPinned - aPinned;
    return b.createdAt - a.createdAt;
  });
  return list;
}

export function taggedPosts(state: AppData, userId: ID): Post[] {
  const viewerId = state.currentUserId;
  return Object.values(state.posts)
    .filter((p) => !p.archived && p.taggedUserIds?.includes(userId) && canSeePosts(state, viewerId, p.userId))
    .sort((a, b) => b.createdAt - a.createdAt);
}

export function savedPosts(state: AppData, userId: ID): Post[] {
  const ids = state.saves[userId] ?? [];
  const viewerId = state.currentUserId;
  return ids
    .map((id) => state.posts[id])
    .filter((p): p is Post => Boolean(p) && !p.archived && canSeePosts(state, viewerId, p.userId))
    .sort((a, b) => b.createdAt - a.createdAt);
}

export function hashtagPosts(state: AppData, rawTag: string): Post[] {
  const tag = rawTag.trim().replace(/^#/, '').toLowerCase();
  if (!tag) return [];
  const viewerId = state.currentUserId;
  return Object.values(state.posts)
    .filter((p) => !p.archived && canSeePosts(state, viewerId, p.userId) && p.hashtags.includes(tag))
    .sort((a, b) => b.createdAt - a.createdAt);
}

export function hashtagDescription(tag: string): string {
  return HASHTAG_DESCRIPTIONS[tag.toLowerCase()] ?? `Posts tagged #${tag.toLowerCase()} — see what people are sharing.`;
}

export interface HashtagInfo {
  tag: string;
  posts: Post[];
}

export function hashtagInfo(state: AppData, rawTag: string): HashtagInfo {
  const tag = rawTag.trim().replace(/^#/, '').toLowerCase();
  return { tag, posts: hashtagPosts(state, tag) };
}

export function highlightsFor(state: AppData, userId: ID): Highlight[] {
  return state.highlights.filter((h) => h.userId === userId).sort((a, b) => b.createdAt - a.createdAt);
}

export function highlightStories(state: AppData, highlight: Highlight): Story[] {
  return highlight.storyIds.map((id) => state.stories[id]).filter((s): s is Story => Boolean(s));
}

export function notificationsFor(state: AppData, userId: ID | null | undefined): NotificationItem[] {
  if (!userId) return [];
  return state.notifications.filter((n) => n.userId === userId).sort((a, b) => b.createdAt - a.createdAt);
}

export function unreadNotificationCount(state: AppData, userId: ID | null | undefined): number {
  if (!userId) return 0;
  let n = 0;
  for (const item of state.notifications) if (item.userId === userId && !item.read) n += 1;
  return n;
}

export function followRequestsFor(state: AppData, userId: ID | null | undefined): ID[] {
  if (!userId) return [];
  return (state.followRequests[userId] ?? []).filter((id) => Boolean(state.users[id]));
}

export interface ChatSummary {
  chat: Chat;
  other: User;
  lastMessage: Message | null;
  unread: number;
}

export function chatSummaries(state: AppData, userId: ID | null | undefined): ChatSummary[] {
  if (!userId) return [];
  const out: ChatSummary[] = [];
  for (const chat of Object.values(state.chats)) {
    if (!chat.participantIds.includes(userId)) continue;
    const otherId = chat.participantIds.find((id) => id !== userId);
    if (!otherId) continue;
    const other = state.users[otherId];
    if (!other) continue;
    const ids = state.messagesByChat[chat.id] ?? [];
    let lastMessage: Message | null = null;
    let unread = 0;
    const readAt = chat.lastReadAt[userId] ?? 0;
    for (const id of ids) {
      const m = state.messages[id];
      if (!m) continue;
      if (!lastMessage || m.createdAt >= lastMessage.createdAt) lastMessage = m;
      if (m.senderId !== userId && m.createdAt > readAt) unread += 1;
    }
    out.push({ chat, other, lastMessage, unread });
  }
  out.sort((a, b) => b.chat.lastMessageAt - a.chat.lastMessageAt);
  return out;
}

export function unreadMessageCount(state: AppData, userId: ID | null | undefined, chatId?: ID): number {
  if (!userId) return 0;
  let n = 0;
  for (const chat of Object.values(state.chats)) {
    if (!chat.participantIds.includes(userId)) continue;
    if (chatId && chat.id !== chatId) continue;
    const readAt = chat.lastReadAt[userId] ?? 0;
    for (const id of state.messagesByChat[chat.id] ?? []) {
      const m = state.messages[id];
      if (m && m.senderId !== userId && m.createdAt > readAt) n += 1;
    }
  }
  return n;
}

export function chatMessages(state: AppData, chatId: ID): Message[] {
  return (state.messagesByChat[chatId] ?? [])
    .map((id) => state.messages[id])
    .filter((m): m is Message => Boolean(m))
    .sort((a, b) => a.createdAt - b.createdAt);
}

export function suggestedUsers(state: AppData, userId: ID | null | undefined, count = 5): User[] {
  if (!userId) return [];
  const following = state.follows[userId] ?? [];
  const list = Object.values(state.users).filter(
    (u) => u.id !== userId && !following.includes(u.id) && !hasRequested(state, u.id, userId),
  );
  list.sort((a, b) => (b.followerBoost ?? 0) - (a.followerBoost ?? 0));
  return list.slice(0, count);
}

export interface NoteView {
  userId: ID;
  text: string;
  createdAt: number;
}

export function notesFor(state: AppData, viewerId: ID | null | undefined, now: number = Date.now()): NoteView[] {
  return Object.values(state.notes)
    .filter((n) => n.userId !== viewerId && Boolean(state.users[n.userId]) && now - n.createdAt < NOTE_TTL_MS)
    .map((n) => ({ userId: n.userId, text: n.text, createdAt: n.createdAt }))
    .sort((a, b) => b.createdAt - a.createdAt);
}

export function ownNote(state: AppData, viewerId: ID | null | undefined, now: number = Date.now()): NoteView | null {
  if (!viewerId) return null;
  const n = state.notes[viewerId];
  if (!n || now - n.createdAt >= NOTE_TTL_MS) return null;
  return { userId: n.userId, text: n.text, createdAt: n.createdAt };
}

export function userByUsername(state: AppData, username: string): User | undefined {
  const handle = username.trim().replace(/^@/, '').toLowerCase();
  return Object.values(state.users).find((u) => u.username.toLowerCase() === handle);
}

export interface HashtagResult {
  tag: string;
  count: number;
}

export interface PlaceResult {
  name: string;
  count: number;
}

export interface SearchResults {
  query: string;
  accounts: User[];
  tags: HashtagResult[];
  places: PlaceResult[];
  posts: Post[];
}

export function emptySearch(query = ''): SearchResults {
  return { query, accounts: [], tags: [], places: [], posts: [] };
}

export function search(state: AppData, rawQuery: string, viewerId: ID | null | undefined): SearchResults {
  const raw = rawQuery.trim();
  const q = raw.toLowerCase();
  if (!q) return emptySearch(raw);
  const tagOnly = q.startsWith('#');
  const userOnly = q.startsWith('@');
  const term = tagOnly || userOnly ? q.slice(1) : q;
  if (!term) return emptySearch(raw);

  const visiblePosts = Object.values(state.posts).filter(
    (p) => !p.archived && canSeePosts(state, viewerId, p.userId),
  );

  const accounts: User[] = [];
  if (!tagOnly) {
    for (const u of Object.values(state.users)) {
      if (u.username.toLowerCase().includes(term) || u.name.toLowerCase().includes(term)) accounts.push(u);
    }
    accounts.sort((a, b) => (b.followerBoost ?? 0) - (a.followerBoost ?? 0));
  }

  const tagCounts = new Map<string, number>();
  const placeCounts = new Map<string, number>();
  const posts: Post[] = [];
  for (const p of visiblePosts) {
    for (const t of p.hashtags) {
      if (!userOnly && t.includes(term)) tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1);
    }
    if (p.location && !tagOnly && !userOnly && p.location.toLowerCase().includes(term)) {
      placeCounts.set(p.location, (placeCounts.get(p.location) ?? 0) + 1);
    }
    if (!userOnly) {
      const inCaption = p.caption.toLowerCase().includes(term);
      const inTag = p.hashtags.some((t) => t.includes(term));
      const inPlace = p.location?.toLowerCase().includes(term) ?? false;
      if (inCaption || inTag || inPlace) posts.push(p);
    }
  }
  posts.sort((a, b) => b.createdAt - a.createdAt);

  const tags: HashtagResult[] = [...tagCounts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);

  const places: PlaceResult[] = [...placeCounts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  return { query: raw, accounts: accounts.slice(0, 12), tags, places, posts: posts.slice(0, 24) };
}

export interface SettingsView {
  settings: Settings;
}

export function settingsOf(state: AppData): Settings {
  return state.settings;
}

export function sessionAccounts(state: AppData): User[] {
  return state.sessionUserIds.map((id) => state.users[id]).filter((u): u is User => Boolean(u));
}

export function otherParticipant(state: AppData, chat: Chat, userId: ID): User | undefined {
  const otherId = chat.participantIds.find((id) => id !== userId);
  return otherId ? state.users[otherId] : undefined;
}
