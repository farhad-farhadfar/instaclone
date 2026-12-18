import { createStore } from 'zustand/vanilla';
import { clampText, extractHashtags, normalizeUsername, validatePassword, validateUsername, isValidWebsite } from '../lib/format';
import { hashPassword } from '../lib/sha256';
import { buildSeedData, defaultSettings } from '../lib/seed';
import {
  DATA_VERSION,
  MAX_BIO,
  MAX_CAPTION,
  MAX_CAROUSEL,
  MAX_COMMENT,
  MAX_MESSAGE,
  MAX_NOTE,
  type AppData,
  type AuthResult,
  type Chat,
  type Comment,
  type CreatePostInput,
  type CreateStoryInput,
  type FollowResult,
  type Highlight,
  type ID,
  type Message,
  type MessageKind,
  type NotificationItem,
  type NotificationKind,
  type Post,
  type PostDeletion,
  type ProfilePatch,
  type Settings,
  type Story,
  type User,
} from '../lib/types';

export interface SendMessageInput {
  kind?: MessageKind;
  text?: string;
  media?: string;
  postId?: ID;
  storyId?: ID;
}

export interface AppActions {
  signUp(input: { name: string; username: string; password: string; avatar?: string }): AuthResult;
  logIn(username: string, password: string): AuthResult;
  logInAs(userId: ID): AuthResult;
  logOut(): void;
  startAddAccount(): void;
  switchAccount(userId: ID): void;
  updateProfile(patch: ProfilePatch): AuthResult;
  togglePrivate(): boolean;
  updateSettings(patch: Partial<Settings>): void;

  toggleFollow(targetId: ID): FollowResult;
  acceptFollowRequest(requesterId: ID): void;
  declineFollowRequest(requesterId: ID): void;

  createPost(input: CreatePostInput): ID | null;
  deletePost(postId: ID): PostDeletion | null;
  restorePost(snapshot: PostDeletion): void;
  updateCaption(postId: ID, caption: string): void;
  togglePin(postId: ID): void;
  toggleArchive(postId: ID): void;
  toggleLike(postId: ID): void;
  toggleSave(postId: ID): boolean;
  addComment(postId: ID, text: string): ID | null;
  deleteComment(commentId: ID): void;
  toggleCommentLike(commentId: ID): void;

  createStory(input: CreateStoryInput): ID | null;
  deleteStory(storyId: ID): void;
  markStorySeen(storyId: ID): void;
  replyToStory(storyId: ID, text: string): ID | null;

  createHighlight(title: string, cover: string, storyIds: ID[]): ID | null;
  deleteHighlight(id: ID): void;

  markNotificationRead(id: ID): void;
  markAllNotificationsRead(): void;

  getOrCreateChat(userId: ID): ID | null;
  sendMessage(chatId: ID, input: SendMessageInput): ID | null;
  markChatRead(chatId: ID): void;
  reactToMessage(messageId: ID, emoji: string): void;
  setNote(text: string): void;

  addRecentSearch(q: string): void;
  removeRecentSearch(q: string): void;
  clearRecentSearches(): void;

  /** Local demo simulation: another account likes a post. */
  simulateLike(postId: ID, actorId: ID): boolean;
  simulateComment(postId: ID, actorId: ID, text: string): ID | null;
  simulateFollow(actorId: ID, targetId: ID): void;
  simulateFollowRequest(actorId: ID, targetId: ID): void;
  simulateAcceptFollowRequest(requesterId: ID, targetId: ID): void;
  simulateStoryView(storyId: ID, viewerId: ID): void;
  simulateMessage(chatId: ID, senderId: ID, text: string): ID | null;

  hydrate(data: AppData): void;
  resetDemoData(now?: number): void;
}

export type AppStore = AppData & AppActions;

let idSeq = 0;
function localId(prefix: string): string {
  idSeq += 1;
  const t = Date.now().toString(36);
  return `${prefix}_${t}${idSeq.toString(36)}`;
}

function notificationAllowed(settings: Settings, kind: NotificationKind): boolean {
  switch (kind) {
    case 'like':
    case 'story_like':
      return settings.notifyLikes;
    case 'comment':
    case 'comment_like':
    case 'mention':
    case 'story_reply':
      return settings.notifyComments;
    case 'follow':
    case 'follow_request':
    case 'follow_accepted':
      return settings.notifyFollows;
  }
}

interface NotifyInput {
  kind: NotificationKind;
  userId: ID;
  actorId: ID;
  postId?: ID;
  commentId?: ID;
  storyId?: ID;
  text?: string;
  createdAt?: number;
}

function currentUser(s: AppData): User | null {
  return s.currentUserId ? s.users[s.currentUserId] ?? null : null;
}

function makeNotification(s: AppData, input: NotifyInput): NotificationItem | null {
  if (!s.users[input.userId] || !s.users[input.actorId]) return null;
  if (input.userId === input.actorId) return null;
  if (input.userId === s.currentUserId && !notificationAllowed(s.settings, input.kind)) return null;
  return {
    id: localId('n'),
    kind: input.kind,
    userId: input.userId,
    actorId: input.actorId,
    postId: input.postId,
    commentId: input.commentId,
    storyId: input.storyId,
    text: input.text,
    createdAt: input.createdAt ?? Date.now(),
    read: false,
  };
}

function withoutUser(list: ID[], userId: ID): ID[] {
  return list.filter((id) => id !== userId);
}

function withUser(list: ID[], userId: ID): ID[] {
  return list.includes(userId) ? list : [...list, userId];
}

export function createAppStore(initial: AppData = buildSeedData()) {
  return createStore<AppStore>()((set, get) => ({
    ...initial,

    signUp(input) {
      const name = input.name.trim();
      const username = normalizeUsername(input.username);
      const password = input.password;
      const s = get();
      if (!name) return { ok: false, error: 'Add your name.', field: 'name' };
      if (name.length > 50) return { ok: false, error: 'That name is too long.', field: 'name' };
      if (!username) return { ok: false, error: 'Pick a username.', field: 'username' };
      if (!validateUsername(username)) {
        return { ok: false, error: 'Usernames are 3–24 characters: letters, numbers, periods and underscores.', field: 'username' };
      }
      if (Object.values(s.users).some((u) => u.username.toLowerCase() === username)) {
        return { ok: false, error: 'That username is already taken. Try another.', field: 'username' };
      }
      if (!validatePassword(password)) {
        return { ok: false, error: 'Use at least 6 characters for your password.', field: 'password' };
      }
      const id = localId('u');
      const user: User = {
        id,
        username,
        name,
        avatar: input.avatar ?? '',
        bio: '',
        isPrivate: false,
        isDemo: false,
        passwordSalt: username,
        passwordHash: hashPassword(password, username),
        createdAt: Date.now(),
      };
      set({
        users: { ...s.users, [id]: user },
        follows: { ...s.follows, [id]: [] },
        saves: { ...s.saves, [id]: [] },
        sessionUserIds: withUser(s.sessionUserIds, id),
        currentUserId: id,
        updatedAt: Date.now(),
      });
      return { ok: true, userId: id };
    },

    logIn(username, password) {
      const handle = normalizeUsername(username);
      const s = get();
      const user = Object.values(s.users).find((u) => u.username.toLowerCase() === handle);
      if (!user) return { ok: false, error: "We couldn't find that username.", field: 'username' };
      const salt = user.passwordSalt ?? user.username;
      const hash = hashPassword(password, salt);
      if (!user.passwordHash || hash !== user.passwordHash) {
        return { ok: false, error: "That username and password don't match.", field: 'password' };
      }
      set({
        sessionUserIds: withUser(s.sessionUserIds, user.id),
        currentUserId: user.id,
        updatedAt: Date.now(),
      });
      return { ok: true, userId: user.id };
    },

    logInAs(userId) {
      const s = get();
      if (!s.users[userId]) return { ok: false, error: 'That account is no longer here.' };
      set({
        sessionUserIds: withUser(s.sessionUserIds, userId),
        currentUserId: userId,
        updatedAt: Date.now(),
      });
      return { ok: true, userId };
    },

    logOut() {
      const s = get();
      const cur = s.currentUserId;
      if (!cur) return;
      const rest = s.sessionUserIds.filter((id) => id !== cur);
      set({
        sessionUserIds: rest,
        currentUserId: rest[0] ?? null,
        updatedAt: Date.now(),
      });
    },

    startAddAccount() {
      const s = get();
      if (s.sessionUserIds.length === 0) return;
      set({ currentUserId: null, updatedAt: Date.now() });
    },

    switchAccount(userId) {
      const s = get();
      if (!s.users[userId] || !s.sessionUserIds.includes(userId)) return;
      set({ currentUserId: userId, updatedAt: Date.now() });
    },

    updateProfile(patch) {
      const s = get();
      const me = currentUser(s);
      if (!me) return { ok: false, error: 'You are logged out.' };
      const next: User = { ...me };
      if (patch.name !== undefined) {
        const name = patch.name.trim();
        if (!name) return { ok: false, error: 'Add your name.', field: 'name' };
        if (name.length > 50) return { ok: false, error: 'That name is too long.', field: 'name' };
        next.name = name;
      }
      if (patch.username !== undefined) {
        const username = normalizeUsername(patch.username);
        if (!validateUsername(username)) {
          return { ok: false, error: 'Usernames are 3–24 characters: letters, numbers, periods and underscores.', field: 'username' };
        }
        const taken = Object.values(s.users).some((u) => u.id !== me.id && u.username.toLowerCase() === username);
        if (taken) return { ok: false, error: 'That username is already taken. Try another.', field: 'username' };
        next.username = username;
      }
      if (patch.bio !== undefined) next.bio = clampText(patch.bio.trim(), MAX_BIO);
      if (patch.website !== undefined) {
        const website = patch.website.trim();
        if (website && !isValidWebsite(website)) return { ok: false, error: 'Enter a valid website, like sara.codes.', field: 'website' };
        next.website = website || undefined;
      }
      if (patch.pronouns !== undefined) next.pronouns = clampText(patch.pronouns.trim(), 20) || undefined;
      if (patch.avatar !== undefined) next.avatar = patch.avatar;
      set({ users: { ...s.users, [me.id]: next }, updatedAt: Date.now() });
      return { ok: true, userId: me.id };
    },

    togglePrivate() {
      const s = get();
      const me = currentUser(s);
      if (!me) return false;
      const nextPrivate = !me.isPrivate;
      const users = { ...s.users, [me.id]: { ...me, isPrivate: nextPrivate } };
      let follows = s.follows;
      let followRequests = s.followRequests;
      let notifications = s.notifications;
      if (!nextPrivate) {
        // A public account accepts everyone who was waiting.
        const pending = s.followRequests[me.id] ?? [];
        if (pending.length) {
          follows = { ...follows };
          for (const requester of pending) {
            if (s.users[requester]) follows[requester] = withUser(follows[requester] ?? [], me.id);
            const note = makeNotification({ ...s, users }, { kind: 'follow_accepted', userId: requester, actorId: me.id });
            if (note) notifications = [note, ...notifications];
          }
          followRequests = { ...followRequests, [me.id]: [] };
        }
      }
      set({ users, follows, followRequests, notifications, updatedAt: Date.now() });
      return nextPrivate;
    },

    updateSettings(patch) {
      const s = get();
      set({ settings: { ...s.settings, ...patch }, updatedAt: Date.now() });
    },

    toggleFollow(targetId) {
      const s = get();
      const me = currentUser(s);
      const target = s.users[targetId];
      if (!me || !target || target.id === me.id) return { status: 'none' };
      const followingList = s.follows[me.id] ?? [];
      if (followingList.includes(targetId)) {
        set({
          follows: { ...s.follows, [me.id]: withoutUser(followingList, targetId) },
          updatedAt: Date.now(),
        });
        return { status: 'none' };
      }
      if (target.isPrivate) {
        const pending = s.followRequests[targetId] ?? [];
        if (pending.includes(me.id)) return { status: 'requested' };
        const note = makeNotification(s, { kind: 'follow_request', userId: targetId, actorId: me.id });
        set({
          followRequests: { ...s.followRequests, [targetId]: [...pending, me.id] },
          notifications: note ? [note, ...s.notifications] : s.notifications,
          updatedAt: Date.now(),
        });
        return { status: 'requested' };
      }
      const note = makeNotification(s, { kind: 'follow', userId: targetId, actorId: me.id });
      set({
        follows: { ...s.follows, [me.id]: [...followingList, targetId] },
        notifications: note ? [note, ...s.notifications] : s.notifications,
        updatedAt: Date.now(),
      });
      return { status: 'following' };
    },

    acceptFollowRequest(requesterId) {
      const s = get();
      const me = currentUser(s);
      if (!me || !s.users[requesterId]) return;
      const pending = (s.followRequests[me.id] ?? []).filter((id) => id !== requesterId);
      if (pending.length === (s.followRequests[me.id] ?? []).length) return;
      const follows = { ...s.follows, [requesterId]: withUser(s.follows[requesterId] ?? [], me.id) };
      let notifications = s.notifications.filter((n) => !(n.kind === 'follow_request' && n.userId === me.id && n.actorId === requesterId));
      const note = makeNotification({ ...s, follows }, { kind: 'follow_accepted', userId: requesterId, actorId: me.id });
      if (note) notifications = [note, ...notifications];
      set({
        follows,
        followRequests: { ...s.followRequests, [me.id]: pending },
        notifications,
        updatedAt: Date.now(),
      });
    },

    declineFollowRequest(requesterId) {
      const s = get();
      const me = currentUser(s);
      if (!me) return;
      const pending = (s.followRequests[me.id] ?? []).filter((id) => id !== requesterId);
      set({
        followRequests: { ...s.followRequests, [me.id]: pending },
        notifications: s.notifications.filter((n) => !(n.kind === 'follow_request' && n.userId === me.id && n.actorId === requesterId)),
        updatedAt: Date.now(),
      });
    },

    createPost(input) {
      const s = get();
      const me = currentUser(s);
      if (!me) return null;
      const kind = input.kind ?? 'photo';
      const media = input.media.filter(Boolean).slice(0, MAX_CAROUSEL);
      const caption = clampText(input.caption.trim(), MAX_CAPTION);
      if (kind === 'photo' && media.length === 0) return null;
      if (kind === 'reel' && !input.video) return null;
      const id = localId(kind === 'reel' ? 'r' : 'p');
      const post: Post = {
        id,
        userId: me.id,
        kind,
        media,
        video: input.video,
        caption,
        location: input.location?.trim() || undefined,
        filter: input.filter && input.filter !== 'normal' ? input.filter : undefined,
        hashtags: extractHashtags(caption),
        altText: input.altText?.trim() || undefined,
        likes: [],
        music: input.music,
        createdAt: Date.now(),
      };
      set({ posts: { ...s.posts, [id]: post }, updatedAt: Date.now() });
      return id;
    },

    deletePost(postId) {
      const s = get();
      const me = currentUser(s);
      const post = s.posts[postId];
      if (!me || !post || post.userId !== me.id) return null;
      const commentIds = s.commentsByPost[postId] ?? [];
      const snapshot: PostDeletion = {
        post,
        comments: commentIds.map((id) => s.comments[id]).filter(Boolean),
        commentIds: [...commentIds],
      };
      const posts = { ...s.posts };
      delete posts[postId];
      const comments = { ...s.comments };
      for (const id of commentIds) delete comments[id];
      const commentsByPost = { ...s.commentsByPost };
      delete commentsByPost[postId];
      const saves: Record<ID, ID[]> = {};
      for (const [userId, list] of Object.entries(s.saves)) saves[userId] = list.filter((id) => id !== postId);
      const notifications = s.notifications.filter((n) => n.postId !== postId);
      set({ posts, comments, commentsByPost, saves, notifications, updatedAt: Date.now() });
      return snapshot;
    },

    restorePost(snapshot) {
      const s = get();
      const comments = { ...s.comments };
      for (const c of snapshot.comments) comments[c.id] = c;
      set({
        posts: { ...s.posts, [snapshot.post.id]: snapshot.post },
        comments,
        commentsByPost: { ...s.commentsByPost, [snapshot.post.id]: snapshot.commentIds },
        updatedAt: Date.now(),
      });
    },

    updateCaption(postId, caption) {
      const s = get();
      const me = currentUser(s);
      const post = s.posts[postId];
      if (!me || !post || post.userId !== me.id) return;
      const next = clampText(caption.trim(), MAX_CAPTION);
      set({
        posts: { ...s.posts, [postId]: { ...post, caption: next, hashtags: extractHashtags(next) } },
        updatedAt: Date.now(),
      });
    },

    togglePin(postId) {
      const s = get();
      const me = currentUser(s);
      const post = s.posts[postId];
      if (!me || !post || post.userId !== me.id) return;
      set({ posts: { ...s.posts, [postId]: { ...post, pinned: !post.pinned } }, updatedAt: Date.now() });
    },

    toggleArchive(postId) {
      const s = get();
      const me = currentUser(s);
      const post = s.posts[postId];
      if (!me || !post || post.userId !== me.id) return;
      const archived = !post.archived;
      set({
        posts: { ...s.posts, [postId]: { ...post, archived, pinned: archived ? false : post.pinned } },
        updatedAt: Date.now(),
      });
    },

    toggleLike(postId) {
      const s = get();
      const me = currentUser(s);
      const post = s.posts[postId];
      if (!me || !post) return;
      const liked = post.likes.includes(me.id);
      const likes = liked ? withoutUser(post.likes, me.id) : [...post.likes, me.id];
      let notifications = s.notifications;
      if (!liked && post.userId !== me.id) {
        const exists = notifications.some((n) => n.kind === 'like' && n.userId === post.userId && n.actorId === me.id && n.postId === postId);
        if (!exists) {
          const note = makeNotification(s, { kind: 'like', userId: post.userId, actorId: me.id, postId });
          if (note) notifications = [note, ...notifications];
        }
      }
      set({
        posts: { ...s.posts, [postId]: { ...post, likes } },
        notifications,
        updatedAt: Date.now(),
      });
    },

    toggleSave(postId) {
      const s = get();
      const me = currentUser(s);
      if (!me || !s.posts[postId]) return false;
      const list = s.saves[me.id] ?? [];
      const saved = list.includes(postId);
      const nextList = saved ? withoutUser(list, postId) : [...list, postId];
      set({ saves: { ...s.saves, [me.id]: nextList }, updatedAt: Date.now() });
      return !saved;
    },

    addComment(postId, text) {
      const s = get();
      const me = currentUser(s);
      const post = s.posts[postId];
      if (!me || !post) return null;
      const body = clampText(text.trim(), MAX_COMMENT);
      if (!body) return null;
      const id = localId('c');
      const comment: Comment = { id, postId, userId: me.id, text: body, createdAt: Date.now(), likes: [] };
      const note = post.userId !== me.id ? makeNotification(s, { kind: 'comment', userId: post.userId, actorId: me.id, postId, commentId: id, text: body }) : null;
      set({
        comments: { ...s.comments, [id]: comment },
        commentsByPost: { ...s.commentsByPost, [postId]: [...(s.commentsByPost[postId] ?? []), id] },
        notifications: note ? [note, ...s.notifications] : s.notifications,
        updatedAt: Date.now(),
      });
      return id;
    },

    deleteComment(commentId) {
      const s = get();
      const me = currentUser(s);
      const comment = s.comments[commentId];
      if (!me || !comment) return;
      const post = s.posts[comment.postId];
      const allowed = comment.userId === me.id || post?.userId === me.id;
      if (!allowed) return;
      const comments = { ...s.comments };
      delete comments[commentId];
      const ids = s.commentsByPost[comment.postId] ?? [];
      set({
        comments,
        commentsByPost: { ...s.commentsByPost, [comment.postId]: withoutUser(ids, commentId) },
        notifications: s.notifications.filter((n) => n.commentId !== commentId),
        updatedAt: Date.now(),
      });
    },

    toggleCommentLike(commentId) {
      const s = get();
      const me = currentUser(s);
      const comment = s.comments[commentId];
      if (!me || !comment) return;
      const liked = comment.likes.includes(me.id);
      const likes = liked ? withoutUser(comment.likes, me.id) : [...comment.likes, me.id];
      let notifications = s.notifications;
      if (!liked && comment.userId !== me.id) {
        const exists = notifications.some((n) => n.kind === 'comment_like' && n.userId === comment.userId && n.actorId === me.id && n.commentId === commentId);
        if (!exists) {
          const note = makeNotification(s, { kind: 'comment_like', userId: comment.userId, actorId: me.id, postId: comment.postId, commentId });
          if (note) notifications = [note, ...notifications];
        }
      }
      set({
        comments: { ...s.comments, [commentId]: { ...comment, likes } },
        notifications,
        updatedAt: Date.now(),
      });
    },

    createStory(input) {
      const s = get();
      const me = currentUser(s);
      if (!me) return null;
      const text = input.text ? clampText(input.text.trim(), 200) : '';
      if (input.kind === 'image' && !input.media) return null;
      if (input.kind === 'text' && !text) return null;
      const id = localId('s');
      const story: Story = {
        id,
        userId: me.id,
        kind: input.kind,
        media: input.kind === 'image' ? input.media : undefined,
        text: input.kind === 'text' ? text : undefined,
        bg: input.kind === 'text' ? input.bg || 'ember' : undefined,
        createdAt: Date.now(),
        viewers: [],
        music: input.music,
      };
      set({
        stories: { ...s.stories, [id]: story },
        storyOrder: [id, ...s.storyOrder.filter((x) => x !== id)],
        updatedAt: Date.now(),
      });
      return id;
    },

    deleteStory(storyId) {
      const s = get();
      const me = currentUser(s);
      const story = s.stories[storyId];
      if (!me || !story || story.userId !== me.id) return;
      const stories = { ...s.stories };
      delete stories[storyId];
      const highlights = s.highlights
        .map((h) => ({ ...h, storyIds: h.storyIds.filter((id) => id !== storyId) }))
        .filter((h) => h.storyIds.length > 0);
      set({
        stories,
        storyOrder: s.storyOrder.filter((id) => id !== storyId),
        highlights,
        updatedAt: Date.now(),
      });
    },

    markStorySeen(storyId) {
      const s = get();
      const me = currentUser(s);
      const story = s.stories[storyId];
      if (!me || !story || story.userId === me.id || story.viewers.includes(me.id)) return;
      set({
        stories: { ...s.stories, [storyId]: { ...story, viewers: [...story.viewers, me.id] } },
      });
    },

    replyToStory(storyId, text) {
      const s = get();
      const me = currentUser(s);
      const story = s.stories[storyId];
      if (!me || !story || story.userId === me.id) return null;
      const body = clampText(text.trim(), MAX_MESSAGE);
      if (!body) return null;
      const chatId = get().getOrCreateChat(story.userId);
      if (!chatId) return null;
      const note = makeNotification(s, { kind: 'story_reply', userId: story.userId, actorId: me.id, storyId, text: body });
      if (note) set({ notifications: [note, ...get().notifications] });
      get().sendMessage(chatId, { kind: 'story_reply', text: body, storyId });
      return chatId;
    },

    createHighlight(title, cover, storyIds) {
      const s = get();
      const me = currentUser(s);
      if (!me) return null;
      const t = clampText(title.trim(), 20);
      const ids = storyIds.filter((id) => s.stories[id]);
      if (!t || ids.length === 0) return null;
      const highlight: Highlight = {
        id: localId('hl'),
        userId: me.id,
        title: t,
        cover,
        storyIds: ids,
        createdAt: Date.now(),
      };
      set({ highlights: [highlight, ...s.highlights], updatedAt: Date.now() });
      return highlight.id;
    },

    deleteHighlight(id) {
      const s = get();
      const me = currentUser(s);
      if (!me) return;
      const h = s.highlights.find((x) => x.id === id);
      if (!h || h.userId !== me.id) return;
      set({ highlights: s.highlights.filter((x) => x.id !== id), updatedAt: Date.now() });
    },

    markNotificationRead(id) {
      const s = get();
      const me = currentUser(s);
      if (!me) return;
      let changed = false;
      const notifications = s.notifications.map((n) => {
        if (n.id === id && n.userId === me.id && !n.read) {
          changed = true;
          return { ...n, read: true };
        }
        return n;
      });
      if (changed) set({ notifications, updatedAt: Date.now() });
    },

    markAllNotificationsRead() {
      const s = get();
      const me = currentUser(s);
      if (!me) return;
      const notifications = s.notifications.map((n) => (n.userId === me.id && !n.read ? { ...n, read: true } : n));
      set({ notifications, updatedAt: Date.now() });
    },

    getOrCreateChat(userId) {
      const s = get();
      const me = currentUser(s);
      if (!me || !s.users[userId] || userId === me.id) return null;
      const existing = Object.values(s.chats).find(
        (c) => c.participantIds.length === 2 && c.participantIds.includes(me.id) && c.participantIds.includes(userId),
      );
      if (existing) return existing.id;
      const id = `dm_${[me.id, userId].sort().join('_')}`;
      const now = Date.now();
      const chat: Chat = {
        id,
        participantIds: [me.id, userId],
        createdAt: now,
        lastMessageAt: now,
        lastReadAt: { [me.id]: now, [userId]: 0 },
      };
      set({
        chats: { ...s.chats, [id]: chat },
        chatOrder: [id, ...s.chatOrder.filter((x) => x !== id)],
        messagesByChat: { ...s.messagesByChat, [id]: [] },
        updatedAt: now,
      });
      return id;
    },

    sendMessage(chatId, input) {
      const s = get();
      const me = currentUser(s);
      const chat = s.chats[chatId];
      if (!me || !chat || !chat.participantIds.includes(me.id)) return null;
      const kind = input.kind ?? 'text';
      const text = input.text ? clampText(input.text.trim(), MAX_MESSAGE) : '';
      if (kind === 'text' || kind === 'story_reply') {
        if (!text) return null;
      } else if (kind === 'image') {
        if (!input.media) return null;
      } else if (kind === 'post' || kind === 'reel') {
        if (!input.postId) return null;
      }
      const createdAt = Math.max(Date.now(), chat.lastMessageAt + 1);
      const id = localId('m');
      const message: Message = {
        id,
        chatId,
        senderId: me.id,
        kind,
        text: text || undefined,
        media: kind === 'image' ? input.media : undefined,
        postId: kind === 'post' || kind === 'reel' ? input.postId : undefined,
        storyId: kind === 'story_reply' ? input.storyId : undefined,
        createdAt,
      };
      const nextChat: Chat = {
        ...chat,
        lastMessageAt: createdAt,
        lastReadAt: { ...chat.lastReadAt, [me.id]: createdAt },
      };
      set({
        messages: { ...s.messages, [id]: message },
        messagesByChat: { ...s.messagesByChat, [chatId]: [...(s.messagesByChat[chatId] ?? []), id] },
        chats: { ...s.chats, [chatId]: nextChat },
        chatOrder: [chatId, ...s.chatOrder.filter((x) => x !== chatId)],
        updatedAt: createdAt,
      });
      return id;
    },

    markChatRead(chatId) {
      const s = get();
      const me = currentUser(s);
      const chat = s.chats[chatId];
      if (!me || !chat) return;
      const now = Math.max(Date.now(), chat.lastMessageAt);
      if ((chat.lastReadAt[me.id] ?? 0) >= now) return;
      set({
        chats: { ...s.chats, [chatId]: { ...chat, lastReadAt: { ...chat.lastReadAt, [me.id]: now } } },
      });
    },

    reactToMessage(messageId, emoji) {
      const s = get();
      const msg = s.messages[messageId];
      if (!msg) return;
      const next: Message = { ...msg };
      if (msg.reaction === emoji) delete next.reaction;
      else next.reaction = emoji;
      set({ messages: { ...s.messages, [messageId]: next }, updatedAt: Date.now() });
    },

    setNote(text) {
      const s = get();
      const me = currentUser(s);
      if (!me) return;
      const body = clampText(text.trim(), MAX_NOTE);
      const notes = { ...s.notes };
      if (!body) delete notes[me.id];
      else notes[me.id] = { userId: me.id, text: body, createdAt: Date.now() };
      set({ notes, updatedAt: Date.now() });
    },

    addRecentSearch(q) {
      const s = get();
      const query = q.trim();
      if (!query) return;
      const rest = s.recentSearches.filter((x) => x.toLowerCase() !== query.toLowerCase());
      set({ recentSearches: [query, ...rest].slice(0, 8), updatedAt: Date.now() });
    },

    removeRecentSearch(q) {
      const s = get();
      set({ recentSearches: s.recentSearches.filter((x) => x !== q), updatedAt: Date.now() });
    },

    clearRecentSearches() {
      set({ recentSearches: [], updatedAt: Date.now() });
    },

    simulateLike(postId, actorId) {
      const s = get();
      const post = s.posts[postId];
      const actor = s.users[actorId];
      if (!post || !actor || actorId === post.userId || post.likes.includes(actorId)) return false;
      const note = makeNotification(s, { kind: 'like', userId: post.userId, actorId, postId });
      set({
        posts: { ...s.posts, [postId]: { ...post, likes: [...post.likes, actorId] } },
        notifications: note ? [note, ...s.notifications] : s.notifications,
        updatedAt: Date.now(),
      });
      return true;
    },

    simulateComment(postId, actorId, text) {
      const s = get();
      const post = s.posts[postId];
      const actor = s.users[actorId];
      const body = clampText(text.trim(), MAX_COMMENT);
      if (!post || !actor || !body) return null;
      const id = localId('c');
      const comment: Comment = { id, postId, userId: actorId, text: body, createdAt: Date.now(), likes: [] };
      const note = makeNotification(s, { kind: 'comment', userId: post.userId, actorId, postId, commentId: id, text: body });
      set({
        comments: { ...s.comments, [id]: comment },
        commentsByPost: { ...s.commentsByPost, [postId]: [...(s.commentsByPost[postId] ?? []), id] },
        notifications: note ? [note, ...s.notifications] : s.notifications,
        updatedAt: Date.now(),
      });
      return id;
    },

    simulateFollow(actorId, targetId) {
      const s = get();
      const actor = s.users[actorId];
      const target = s.users[targetId];
      if (!actor || !target || actorId === targetId) return;
      if ((s.follows[actorId] ?? []).includes(targetId)) return;
      if (target.isPrivate) {
        get().simulateFollowRequest(actorId, targetId);
        return;
      }
      const note = makeNotification(s, { kind: 'follow', userId: targetId, actorId });
      set({
        follows: { ...s.follows, [actorId]: [...(s.follows[actorId] ?? []), targetId] },
        notifications: note ? [note, ...s.notifications] : s.notifications,
        updatedAt: Date.now(),
      });
    },

    simulateFollowRequest(actorId, targetId) {
      const s = get();
      const actor = s.users[actorId];
      const target = s.users[targetId];
      if (!actor || !target || actorId === targetId) return;
      const pending = s.followRequests[targetId] ?? [];
      if (pending.includes(actorId)) return;
      const note = makeNotification(s, { kind: 'follow_request', userId: targetId, actorId });
      set({
        followRequests: { ...s.followRequests, [targetId]: [...pending, actorId] },
        notifications: note ? [note, ...s.notifications] : s.notifications,
        updatedAt: Date.now(),
      });
    },

    simulateAcceptFollowRequest(requesterId, targetId) {
      const s = get();
      const requester = s.users[requesterId];
      const target = s.users[targetId];
      if (!requester || !target || requesterId === targetId) return;
      const pending = s.followRequests[targetId] ?? [];
      if (!pending.includes(requesterId)) return;
      const follows = { ...s.follows, [requesterId]: withUser(s.follows[requesterId] ?? [], targetId) };
      const note = makeNotification({ ...s, follows }, { kind: 'follow_accepted', userId: requesterId, actorId: targetId });
      set({
        follows,
        followRequests: { ...s.followRequests, [targetId]: pending.filter((id) => id !== requesterId) },
        notifications: note ? [note, ...s.notifications] : s.notifications,
        updatedAt: Date.now(),
      });
    },

    simulateStoryView(storyId, viewerId) {
      const s = get();
      const story = s.stories[storyId];
      if (!story || !s.users[viewerId] || story.userId === viewerId || story.viewers.includes(viewerId)) return;
      set({
        stories: { ...s.stories, [storyId]: { ...story, viewers: [...story.viewers, viewerId] } },
        updatedAt: Date.now(),
      });
    },

    simulateMessage(chatId, senderId, text) {
      const s = get();
      const chat = s.chats[chatId];
      const body = clampText(text.trim(), MAX_MESSAGE);
      if (!chat || !body || !chat.participantIds.includes(senderId)) return null;
      const createdAt = Math.max(Date.now(), chat.lastMessageAt + 1);
      const id = localId('m');
      const message: Message = { id, chatId, senderId, kind: 'text', text: body, createdAt };
      set({
        messages: { ...s.messages, [id]: message },
        messagesByChat: { ...s.messagesByChat, [chatId]: [...(s.messagesByChat[chatId] ?? []), id] },
        chats: { ...s.chats, [chatId]: { ...chat, lastMessageAt: createdAt } },
        chatOrder: [chatId, ...s.chatOrder.filter((x) => x !== chatId)],
        updatedAt: createdAt,
      });
      return id;
    },

    hydrate(data) {
      set({
        ...data,
        version: DATA_VERSION,
        settings: { ...defaultSettings(), ...data.settings },
      });
    },

    resetDemoData(now) {
      const fresh = buildSeedData(now ?? Date.now());
      set({ ...fresh });
    },
  }));
}

export type AppStoreApi = ReturnType<typeof createAppStore>;

export function freshSettings(): Settings {
  return defaultSettings();
}
