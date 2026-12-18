import { beforeEach, describe, expect, it } from 'vitest';
import { createAppStore, type AppStore } from '../appStore';
import { buildSeedData, DEMO_USER_ID } from '../../lib/seed';
import {
  activeStories,
  chatSummaries,
  feedPosts,
  likeCount,
  notesFor,
  notificationsFor,
  search,
  unreadMessageCount,
  unreadNotificationCount,
  userPosts,
} from '../selectors';
import { DEMO_PASSWORD, type ID } from '../../lib/types';

const NOW = Date.now();
const MIN = 60_000;


function live(store: { getState: () => AppStore }): AppStore {
  return new Proxy({} as AppStore, {
    get(_t, prop) {
      const state = store.getState() as unknown as Record<PropertyKey, unknown>;
      const v = state[prop];
      return typeof v === 'function' ? (v as (...args: unknown[]) => unknown).bind(state) : v;
    },
    has(_t, prop) {
      return prop in (store.getState() as unknown as object);
    },
    ownKeys() {
      return Reflect.ownKeys(store.getState() as unknown as object);
    },
    getOwnPropertyDescriptor(_t, prop) {
      return {
        configurable: true,
        enumerable: true,
        value: (store.getState() as unknown as Record<PropertyKey, unknown>)[prop],
      };
    },
  });
}

function makeStore(): AppStore {
  const store = live(createAppStore(buildSeedData(NOW)));
  store.logInAs(DEMO_USER_ID);
  return store;
}

function continueWith(s: AppStore): AppStore {
  return s;
}

describe('auth', () => {
  let s: AppStore;
  beforeEach(() => {
    s = makeStore();
    void continueWith(s);
  });

  it('signs up a new account with validation', () => {
    expect(s.signUp({ name: '', username: 'new.user', password: 'secret1' })).toMatchObject({ ok: false, field: 'name' });
    expect(s.signUp({ name: 'New User', username: 'x', password: 'secret1' })).toMatchObject({ ok: false, field: 'username' });
    expect(s.signUp({ name: 'New User', username: 'AVA.CHEN', password: 'secret1' })).toMatchObject({ ok: false, field: 'username' });
    expect(s.signUp({ name: 'New User', username: 'new.user', password: '123' })).toMatchObject({ ok: false, field: 'password' });
    const res = s.signUp({ name: 'New User', username: 'New.User', password: 'secret1', avatar: 'grad:2' });
    expect(res.ok).toBe(true);
    const id = res.userId as ID;
    expect(s.users[id].username).toBe('new.user');
    expect(s.currentUserId).toBe(id);
    expect(s.sessionUserIds).toEqual([DEMO_USER_ID, id]);
    expect(s.saves[id]).toEqual([]);
    expect(s.follows[id]).toEqual([]);
  });

  it('logs in with a password and rejects bad credentials', () => {
    const out = live(createAppStore(buildSeedData(NOW)));
    expect(out.currentUserId).toBeNull();
    expect(out.logIn('ghost', 'whatever').ok).toBe(false);
    expect(out.logIn('sara.rahimi', 'wrong-password')).toMatchObject({ ok: false, field: 'password' });
    expect(out.currentUserId).toBeNull();
    const ok = out.logIn('@Sara.Rahimi', DEMO_PASSWORD);
    expect(ok.ok).toBe(true);
    expect(out.currentUserId).toBe('u_sara');
    expect(out.sessionUserIds).toEqual(['u_sara']);
  });

  it('supports one-tap demo login, switching and logout without losing data', () => {
    expect(s.logInAs('u_ava').ok).toBe(true);
    expect(s.currentUserId).toBe('u_ava');
    expect(s.sessionUserIds).toEqual(['u_sara', 'u_ava']);
    s.switchAccount('u_sara');
    expect(s.currentUserId).toBe('u_sara');
    s.switchAccount('nope');
    expect(s.currentUserId).toBe('u_sara');
    s.logOut();
    expect(s.currentUserId).toBe('u_ava');
    s.logOut();
    expect(s.currentUserId).toBeNull();
    expect(Object.keys(s.users)).toHaveLength(12);
    expect(s.posts.p07).toBeTruthy();
    s.logInAs('u_ava');
    s.startAddAccount();
    expect(s.currentUserId).toBeNull();
    expect(s.sessionUserIds).toEqual(['u_ava']);
  });
});

describe('profile + privacy', () => {
  it('updates the profile with validation', () => {
    const s = makeStore();
    expect(s.updateProfile({ name: '  ' })).toMatchObject({ ok: false, field: 'name' });
    expect(s.updateProfile({ username: 'ava.chen' })).toMatchObject({ ok: false, field: 'username' });
    expect(s.updateProfile({ website: 'not a url' })).toMatchObject({ ok: false, field: 'website' });
    expect(s.updateProfile({ name: 'Sara R.', bio: 'x'.repeat(200), website: 'sara.codes', pronouns: 'she/her' }).ok).toBe(true);
    expect(s.users.u_sara.name).toBe('Sara R.');
    expect(s.users.u_sara.bio.length).toBe(150);
    expect(s.users.u_sara.website).toBe('sara.codes');
    expect(s.updateProfile({ username: 'sara.new' }).ok).toBe(true);
    expect(s.users.u_sara.username).toBe('sara.new');
    expect(s.logIn('sara.new', DEMO_PASSWORD).ok).toBe(true);
  });

  it('turning private on accepts every waiting request when turned off', () => {
    const s = makeStore();
    expect(s.users.u_sara.isPrivate).toBe(false);
    expect(s.togglePrivate()).toBe(true);
    expect(s.users.u_sara.isPrivate).toBe(true);
    expect(s.followRequests.u_sara).toEqual(['u_zara']);
    s.simulateFollowRequest('u_ava', 'u_sara');
    expect(s.followRequests.u_sara).toEqual(['u_zara', 'u_ava']);
    expect(s.notifications.some((n) => n.kind === 'follow_request' && n.actorId === 'u_ava')).toBe(true);
    expect(s.togglePrivate()).toBe(false);
    expect(s.users.u_sara.isPrivate).toBe(false);
    expect(s.followRequests.u_sara).toEqual([]);
    expect(s.follows.u_zara).toContain('u_sara');
    expect(s.follows.u_ava).toContain('u_sara');
    expect(s.notifications.some((n) => n.kind === 'follow_accepted' && n.userId === 'u_ava')).toBe(true);
    expect(s.notifications.some((n) => n.kind === 'follow_accepted' && n.userId === 'u_zara')).toBe(true);
  });
});

describe('follows', () => {
  it('follows public accounts immediately and unfollows cleanly', () => {
    const s = makeStore();
    s.logOut();
    s.logOut();
    s.logInAs('u_sara');
    // Sara already follows ava in the seed; use liam -> toggle off then on.
    expect(s.toggleFollow('u_liam').status).toBe('none');
    expect(s.follows.u_sara).not.toContain('u_liam');
    expect(s.toggleFollow('u_liam').status).toBe('following');
    expect(s.follows.u_sara).toContain('u_liam');
    const note = s.notifications.find((n) => n.kind === 'follow' && n.actorId === 'u_sara' && n.userId === 'u_liam');
    expect(note).toBeTruthy();
    expect(s.toggleFollow('u_sara').status).toBe('none');
  });

  it('sends a request to a private account', () => {
    const s = makeStore();
    expect(s.users.u_zara.isPrivate).toBe(true);
    expect(s.toggleFollow('u_zara').status).toBe('requested');
    expect(s.followRequests.u_zara).toContain('u_sara');
    expect(s.toggleFollow('u_zara').status).toBe('requested');
    expect((s.followRequests.u_zara ?? []).filter((id) => id === 'u_sara')).toHaveLength(1);
  });

  it('accepts and declines requests', () => {
    const s = makeStore();
    expect(s.followRequests.u_sara).toContain('u_zara');
    s.acceptFollowRequest('u_zara');
    expect(s.followRequests.u_sara).not.toContain('u_zara');
    expect(s.follows.u_zara).toContain('u_sara');
    expect(s.notifications.some((n) => n.kind === 'follow_request' && n.actorId === 'u_zara')).toBe(false);
    expect(s.notifications.some((n) => n.kind === 'follow_accepted' && n.userId === 'u_zara')).toBe(true);
    s.declineFollowRequest('u_ava');
    expect(s.followRequests.u_sara).toEqual([]);
    expect(s.notifications.some((n) => n.kind === 'follow_request' && n.actorId === 'u_ava')).toBe(false);
  });
});

describe('posts, likes, saves, comments', () => {
  it('creates posts and validates input', () => {
    const s = makeStore();
    expect(s.createPost({ media: [], caption: 'no photo' })).toBeNull();
    expect(s.createPost({ kind: 'reel', media: ['/x.jpg'], caption: 'no video' })).toBeNull();
    const id = s.createPost({
      media: ['/a.jpg', '/b.jpg', '/c.jpg', '/d.jpg', '/e.jpg', '/f.jpg'],
      caption: '  sunset run #Travel #coffee  ',
      filter: 'normal',
      location: 'Home',
    });
    expect(id).toBeTruthy();
    const post = s.posts[id as ID];
    expect(post.caption).toBe('sunset run #Travel #coffee');
    expect(post.hashtags).toEqual(['travel', 'coffee']);
    expect(post.media).toHaveLength(5);
    expect(post.filter).toBeUndefined();
    expect(post.location).toBe('Home');
    expect(post.likes).toEqual([]);
    const reel = s.createPost({ kind: 'reel', media: ['/p.jpg'], video: 'media:vid', caption: 'reel time', music: { title: 'Bloom', artist: 'Lumen' } });
    expect(reel).toBeTruthy();
    expect(s.posts[reel as ID].kind).toBe('reel');
    expect(s.posts[reel as ID].video).toBe('media:vid');
  });

  it('deletes and restores a post with its comments', () => {
    const s = makeStore();
    const commentIds = [...(s.commentsByPost.p07 ?? [])];
    expect(commentIds.length).toBeGreaterThan(0);
    const snapshot = s.deletePost('p07');
    expect(snapshot).toBeTruthy();
    expect(s.posts.p07).toBeUndefined();
    expect(s.commentsByPost.p07).toBeUndefined();
    expect(s.saves.u_sara).not.toContain('p07');
    expect(s.deletePost('p01')).toBeNull();
    s.restorePost(snapshot!);
    expect(s.posts.p07).toBeTruthy();
    expect(s.commentsByPost.p07).toEqual(commentIds);
    expect(s.comments[commentIds[0]]).toBeTruthy();
  });

  it('pins, archives and edits captions on own posts only', () => {
    const s = makeStore();
    s.updateCaption('p17', 'new caption #slow');
    expect(s.posts.p17.caption).toBe('new caption #slow');
    expect(s.posts.p17.hashtags).toEqual(['slow']);
    s.updateCaption('p01', 'not mine');
    expect(s.posts.p01.caption).not.toBe('not mine');
    expect(s.posts.p17.pinned).toBeUndefined();
    s.togglePin('p17');
    expect(s.posts.p17.pinned).toBe(true);
    s.toggleArchive('p17');
    expect(s.posts.p17.archived).toBe(true);
    expect(s.posts.p17.pinned).toBe(false);
    s.toggleArchive('p17');
    expect(s.posts.p17.archived).toBe(false);
    s.toggleArchive('p01');
    expect(s.posts.p01.archived).toBeUndefined();
  });

  it('toggles likes and saves with accurate counts', () => {
    const s = makeStore();
    const before = likeCount(s.posts.p06);
    expect(s.posts.p06.likes).not.toContain('u_sara');
    s.toggleLike('p06');
    expect(s.posts.p06.likes).toContain('u_sara');
    expect(likeCount(s.posts.p06)).toBe(before + 1);
    expect(s.notifications.some((n) => n.kind === 'like' && n.actorId === 'u_sara' && n.postId === 'p06')).toBe(true);
    s.toggleLike('p06');
    expect(s.posts.p06.likes).not.toContain('u_sara');
    expect(likeCount(s.posts.p06)).toBe(before);
    expect(s.saves.u_sara).not.toContain('p07');
    expect(s.toggleSave('p07')).toBe(true);
    expect(s.saves.u_sara).toContain('p07');
    expect(s.toggleSave('p07')).toBe(false);
    expect(s.toggleSave('nope')).toBe(false);
  });

  it('adds, likes and deletes comments with permissions', () => {
    const s = makeStore();
    expect(s.addComment('p06', '   ')).toBeNull();
    const count = (s.commentsByPost.p06 ?? []).length;
    const id = s.addComment('p01', '  so good!  ');
    expect(id).toBeTruthy();
    expect(s.comments[id as ID].text).toBe('so good!');
    expect((s.commentsByPost.p01 ?? []).length).toBeGreaterThan(0);
    const added = s.addComment('p06', 'commenting here');
    expect(s.commentsByPost.p06?.length).toBe(count + 1);
    expect(s.notifications.some((n) => n.kind === 'comment' && n.actorId === 'u_sara' && n.postId === 'p06')).toBe(true);
    s.toggleCommentLike(added as ID);
    expect(s.comments[added as ID].likes).toContain('u_sara');
    s.toggleCommentLike(added as ID);
    expect(s.comments[added as ID].likes).not.toContain('u_sara');
    s.deleteComment(added as ID);
    expect(s.comments[added as ID]).toBeUndefined();
    expect(s.commentsByPost.p06).toHaveLength(count);
    // Post owners can delete other people's comments; non-owners cannot.
    const foreign = s.addComment('p06', 'mine to delete');
    s.logOut();
    s.logInAs('u_ava');
    s.deleteComment(foreign as ID);
    expect(s.comments[foreign as ID]).toBeDefined();
    s.logOut();
    s.logInAs('u_sara');
    s.deleteComment(foreign as ID);
    expect(s.comments[foreign as ID]).toBeUndefined();
  });
});

describe('stories and highlights', () => {
  it('creates, views, replies to and deletes stories', () => {
    const s = makeStore();
    expect(s.createStory({ kind: 'image' })).toBeNull();
    expect(s.createStory({ kind: 'text', text: '   ' })).toBeNull();
    const id = s.createStory({ kind: 'text', text: '  hello world  ', bg: 'sun' });
    expect(id).toBeTruthy();
    expect(s.stories[id as ID].text).toBe('hello world');
    expect(s.stories[id as ID].bg).toBe('sun');
    expect(s.storyOrder[0]).toBe(id);
    s.markStorySeen(id as ID);
    expect(s.stories[id as ID].viewers).toEqual([]);
    s.logOut();
    s.logInAs('u_ava');
    s.markStorySeen(id as ID);
    s.markStorySeen(id as ID);
    expect(s.stories[id as ID].viewers).toEqual(['u_ava']);
    const chatId = s.replyToStory('s01', '  love this  ');
    expect(chatId).toBe('dm_ava');
    expect(s.messages[s.messagesByChat.dm_ava.slice(-1)[0]].kind).toBe('story_reply');
    expect(s.messages[s.messagesByChat.dm_ava.slice(-1)[0]].text).toBe('love this');
    expect(s.notifications.some((n) => n.kind === 'story_reply' && n.userId === 'u_sara' && n.storyId === 's01')).toBe(true);
    s.logOut();
    s.logInAs('u_sara');
    s.deleteStory(id as ID);
    expect(s.stories[id as ID]).toBeUndefined();
    expect(s.storyOrder).not.toContain(id);
  });

  it('creates and deletes highlights for own stories', () => {
    const s = makeStore();
    expect(s.createHighlight('', '/c.jpg', ['h01'])).toBeNull();
    expect(s.createHighlight('trips', '/c.jpg', [])).toBeNull();
    const id = s.createHighlight(' coffee ', '/media/seed/posts/latte.jpg', ['h01', 'h03']);
    expect(id).toBeTruthy();
    expect(s.highlights[0].title).toBe('coffee');
    expect(s.highlights[0].storyIds).toEqual(['h01', 'h03']);
    s.deleteHighlight(id as ID);
    expect(s.highlights.find((h) => h.id === id)).toBeUndefined();
    s.deleteStory('h01');
    expect(s.stories.h01).toBeUndefined();
    const trips = s.highlights.find((h) => h.id === 'hl01');
    expect(trips?.storyIds).toEqual(['h02']);
  });
});

describe('notifications', () => {
  it('marks read and counts unread', () => {
    const s = makeStore();
    expect(unreadNotificationCount(s, 'u_sara')).toBe(5);
    expect(notificationsFor(s, 'u_sara')[0].createdAt).toBeGreaterThanOrEqual(notificationsFor(s, 'u_sara')[1].createdAt);
    const firstUnread = notificationsFor(s, 'u_sara').find((n) => !n.read)!;
    s.markNotificationRead(firstUnread.id);
    expect(unreadNotificationCount(s, 'u_sara')).toBe(4);
    s.markAllNotificationsRead();
    expect(unreadNotificationCount(s, 'u_sara')).toBe(0);
    expect(s.markNotificationRead('nope')).toBeUndefined();
  });

  it('respects notification toggles for the current user', () => {
    const s = makeStore();
    const actor = Object.values(s.users).find(
      (u) =>
        u.id !== 'u_sara' &&
        s.notifications.every((n) => !(n.kind === 'comment' && n.postId === 'p07' && n.actorId === u.id)),
    )!;
    s.updateSettings({ notifyComments: false });
    const before = s.notifications.length;
    s.simulateComment('p07', actor.id, 'muted comment');
    expect(s.notifications.length).toBe(before);
    expect(s.comments[s.commentsByPost.p07[s.commentsByPost.p07.length - 1]].text).toBe('muted comment');
    s.updateSettings({ notifyComments: true });
    s.simulateComment('p07', actor.id, 'loud comment');
    expect(s.notifications.length).toBe(before + 1);
    expect(s.notifications[0].kind).toBe('comment');
    expect(s.notifications[0].text).toBe('loud comment');
  });

  it('tracks demo-user notifications from the local simulation', () => {
    const s = makeStore();
    const actor = Object.values(s.users).find(
      (u) => u.id !== 'u_sara' && !s.posts.p07.likes.includes(u.id),
    )!;
    const before = s.notifications.length;
    expect(s.simulateLike('p07', actor.id)).toBe(true);
    expect(s.simulateLike('p07', actor.id)).toBe(false);
    expect(s.simulateLike('p07', 'u_sara')).toBe(false);
    expect(s.notifications[0].kind).toBe('like');
    expect(s.notifications[0].actorId).toBe(actor.id);
    expect(s.notifications.length).toBe(before + 1);
    const cid = s.simulateComment('p07', 'u_liam', 'great shot');
    expect(cid).toBeTruthy();
    expect(s.comments[cid as ID].userId).toBe('u_liam');
    s.simulateStoryView('s01', 'u_noah');
    expect(s.stories.s01.viewers).toContain('u_noah');
    s.simulateStoryView('s01', 'u_noah');
    expect(s.stories.s01.viewers.filter((v) => v === 'u_noah')).toHaveLength(1);
    s.simulateFollow('u_zara', 'u_chloe');
    expect(s.followRequests.u_chloe).toContain('u_zara');
    s.simulateAcceptFollowRequest('u_zara', 'u_chloe');
    expect(s.follows.u_zara).toContain('u_chloe');
    expect(s.followRequests.u_chloe).not.toContain('u_zara');
  });
});

describe('messages, notes and search', () => {
  it('opens chats, sends messages and tracks unread counts', () => {
    const s = makeStore();
    expect(unreadMessageCount(s, 'u_sara')).toBe(3);
    expect(chatSummaries(s, 'u_sara')).toHaveLength(5);
    expect(chatSummaries(s, 'u_sara')[0].chat.id).toBe('dm_ava');
    const chatId = s.getOrCreateChat('u_kian');
    expect(chatId).toBe('dm_u_kian_u_sara');
    expect(s.getOrCreateChat('u_kian')).toBe(chatId);
    expect(s.getOrCreateChat('u_sara')).toBeNull();
    expect(s.sendMessage(chatId!, { text: '   ' })).toBeNull();
    expect(s.sendMessage(chatId!, { kind: 'image' })).toBeNull();
    expect(s.sendMessage(chatId!, { kind: 'post' })).toBeNull();
    const mid = s.sendMessage(chatId!, { text: '  hey Kian  ' });
    expect(mid).toBeTruthy();
    expect(s.messages[mid as ID].text).toBe('hey Kian');
    expect(s.chatOrder[0]).toBe(chatId);
    expect(unreadMessageCount(s, 'u_sara', chatId!)).toBe(0);
    expect(unreadMessageCount(s, 'u_kian', chatId!)).toBe(1);
    s.markChatRead(chatId!);
    expect(s.chats[chatId!].lastReadAt.u_sara).toBeGreaterThanOrEqual(s.messages[mid as ID].createdAt);
    const simId = s.simulateMessage('dm_u_kian_u_sara', 'u_kian', 'hello back');
    expect(simId).toBeTruthy();
    expect(unreadMessageCount(s, 'u_sara', 'dm_u_kian_u_sara')).toBe(1);
    s.simulateMessage('dm_u_kian_u_sara', 'u_kian', 'ping');
    expect(s.chats.dm_u_kian_u_sara.lastMessageAt).toBeGreaterThanOrEqual(s.messages[simId as ID].createdAt);
    expect(s.reactToMessage(mid as ID, '❤️')).toBeUndefined();
    expect(s.messages[mid as ID].reaction).toBe('❤️');
    s.reactToMessage(mid as ID, '❤️');
    expect(s.messages[mid as ID].reaction).toBeUndefined();
    expect(s.sendMessage('nope', { text: 'hi' })).toBeNull();
  });

  it('sets and expires notes', () => {
    const s = makeStore();
    expect(notesFor(s, 'u_sara', NOW)).toHaveLength(4);
    s.setNote('  coffee time  ');
    expect(s.notes.u_sara.text).toBe('coffee time');
    expect(notesFor(s, 'u_ava', NOW).some((n) => n.userId === 'u_sara')).toBe(true);
    expect(notesFor(s, 'u_sara', NOW)).toHaveLength(4);
    s.setNote('   ');
    expect(s.notes.u_sara).toBeUndefined();
    expect(notesFor(s, 'u_ava', NOW)).toHaveLength(3);
    expect(notesFor(s, 'u_sara', NOW + 25 * 60 * MIN)).toHaveLength(0);
  });

  it('searches accounts, tags, places and posts locally', () => {
    const s = makeStore();
    const users = search(s, 'ava', 'u_sara');
    expect(users.accounts.map((u) => u.username)).toContain('ava.chen');
    expect(search(s, 'coffee', 'u_sara').posts.length).toBeGreaterThan(0);
    expect(search(s, 'travel', 'u_sara').posts.length).toBeGreaterThan(0);
    const tag = search(s, '#travel', 'u_sara');
    expect(tag.accounts).toHaveLength(0);
    expect(tag.tags[0].tag).toBe('travel');
    const onlyTags = search(s, 'travel', 'u_sara');
    expect(onlyTags.tags.every((t) => t.tag.includes('travel'))).toBe(true);
    expect(onlyTags.tags.map((t) => t.tag)).not.toContain('plants');
    const at = search(s, '@sara', 'u_sara');
    expect(at.accounts.every((u) => u.username.includes('sara'))).toBe(true);
    expect(at.tags).toHaveLength(0);
    const place = search(s, 'tajrish', 'u_sara');
    expect(place.places.map((p) => p.name)).toContain('Tajrish Market');
    const none = search(s, 'zzzz', 'u_sara');
    expect(none.accounts.length + none.tags.length + none.posts.length).toBe(0);
    expect(search(s, '   ', 'u_sara').accounts).toHaveLength(0);
    s.addRecentSearch('  coffee ');
    s.addRecentSearch('travel');
    s.addRecentSearch('COFFEE');
    expect(s.recentSearches).toEqual(['COFFEE', 'travel']);
    s.removeRecentSearch('travel');
    expect(s.recentSearches).toEqual(['COFFEE']);
    s.clearRecentSearches();
    expect(s.recentSearches).toEqual([]);
  });
});

describe('reset + hydrate', () => {
  it('resets the demo world and clears the session', () => {
    const s = makeStore();
    s.toggleLike('p06');
    s.createPost({ media: ['media:x'], caption: 'temp', });
    s.resetDemoData(NOW);
    expect(s.currentUserId).toBeNull();
    expect(s.sessionUserIds).toEqual([]);
    expect(Object.keys(s.posts)).toHaveLength(30);
    expect(s.notifications).toHaveLength(14);
    expect(s.recentSearches).toEqual([]);
    expect(feedPosts(s)).toEqual([]);
  });

  it('hydrates a snapshot back into the store', () => {
    const s = makeStore();
    s.toggleSave('p06');
    const saved = { ...s };
    const likesBefore = likeCount(s.posts.p07);
    const fresh = live(createAppStore(buildSeedData(NOW)));
    fresh.hydrate(saved);
    expect(fresh.currentUserId).toBe('u_sara');
    expect(fresh.saves.u_sara).toContain('p06');
    expect(activeStories(fresh, 'u_sara', NOW)).toHaveLength(1);
    expect(userPosts(fresh, 'u_chloe', { kind: 'photo' }).length).toBeGreaterThan(0);
    expect(notesFor(fresh, 'u_sara', NOW).length).toBe(4);
    expect(unreadNotificationCount(fresh, 'u_sara')).toBe(5);
    expect(likeCount(fresh.posts.p07)).toBe(likesBefore);
  });
});
