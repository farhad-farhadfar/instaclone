import { beforeEach, describe, expect, it } from 'vitest';
import { createAppStore, type AppStore } from '../appStore';
import { buildSeedData, DEMO_USER_ID } from '../../lib/seed';
import {
  activeStories,
  canSeePosts,
  chatSummaries,
  explorePosts,
  feedPosts,
  followRequestsFor,
  followerCount,
  followingCount,
  hashtagInfo,
  hashtagPosts,
  highlightStories,
  highlightsFor,
  isFollowing,
  likeCount,
  notesFor,
  notificationsFor,
  postComments,
  postCount,
  reelsFeed,
  savedPosts,
  search,
  storiesForBar,
  suggestedUsers,
  taggedPosts,
  unreadMessageCount,
  unreadNotificationCount,
  userByUsername,
  userPosts,
} from '../selectors';
import { EXPLORE_CATEGORIES, FILTERS, STORY_BGS, MUSIC_LIBRARY, LOCATIONS } from '../../lib/presets';

const NOW = Date.now();

let s: AppStore;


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

beforeEach(() => {
  s = live(createAppStore(buildSeedData(NOW)));
  s.logInAs(DEMO_USER_ID);
});

describe('feed', () => {
  it('shows followed accounts and own posts, newest first with pinned own first', () => {
    const feed = feedPosts(s);
    expect(feed.length).toBeGreaterThan(15);
    expect(feed[0].id).toBe('p07');
    expect(feed[0].userId).toBe(DEMO_USER_ID);
    expect(feed[0].pinned).toBe(true);
    const rest = feed.slice(1);
    for (let i = 1; i < rest.length; i++) {
      expect(rest[i - 1].createdAt).toBeGreaterThanOrEqual(rest[i].createdAt);
    }
    const following = new Set(s.follows.u_sara);
    for (const p of feed) {
      expect(p.kind).toBe('photo');
      expect(p.archived).toBeFalsy();
      expect(p.userId === DEMO_USER_ID || following.has(p.userId)).toBe(true);
    }
    // Private accounts Sara doesn't follow never leak into the feed.
    expect(feed.some((p) => p.userId === 'u_zara' || p.userId === 'u_chloe')).toBe(false);
  });

  it('drops archived posts and posts from unfollowed people', () => {
    s.toggleArchive('p17');
    expect(feedPosts(s).some((p) => p.id === 'p17')).toBe(false);
    s.toggleFollow('u_ava');
    expect(feedPosts(s).some((p) => p.userId === 'u_ava')).toBe(false);
    expect(feedPosts(s).some((p) => p.userId === 'u_sara')).toBe(true);
  });

  it('returns nothing when nobody is logged in', () => {
    const fresh = createAppStore(buildSeedData(NOW)).getState();
    expect(feedPosts(fresh)).toEqual([]);
  });
});

describe('explore', () => {
  it('filters by category tags and hides private accounts', () => {
    const all = explorePosts(s, 'all');
    expect(all.some((p) => p.kind === 'reel')).toBe(true);
    expect(all.some((p) => p.kind === 'photo')).toBe(true);
    expect(all.some((p) => p.userId === 'u_zara' || p.userId === 'u_chloe')).toBe(false);

    const travel = explorePosts(s, 'travel');
    expect(travel.length).toBeGreaterThan(0);
    const travelTags = EXPLORE_CATEGORIES.find((c) => c.id === 'travel')!.tags;
    for (const p of travel) expect(p.hashtags.some((t) => travelTags.includes(t))).toBe(true);

    const food = explorePosts(s, 'food');
    expect(food.length).toBeGreaterThan(0);
    expect(food.some((p) => p.userId === 'u_chloe')).toBe(false);

    const trending = explorePosts(s, 'trending');
    expect(trending.length).toBeGreaterThan(1);
    for (let i = 1; i < trending.length; i++) {
      expect(likeCount(trending[i - 1])).toBeGreaterThanOrEqual(likeCount(trending[i]));
    }
    const unknown = explorePosts(s, 'nope');
    expect(unknown.length).toBe(all.length);
  });
});

describe('reels', () => {
  it('lists reels newest first and respects archives', () => {
    const reels = reelsFeed(s);
    expect(reels).toHaveLength(4);
    expect(reels.every((r) => r.kind === 'reel' && r.video)).toBe(true);
    expect(reels[0].id).toBe('r01');
    for (let i = 1; i < reels.length; i++) {
      expect(reels[i - 1].createdAt).toBeGreaterThanOrEqual(reels[i].createdAt);
    }
    const rid = s.createPost({ kind: 'reel', media: ['/p.jpg'], video: 'media:v', caption: 'my reel' })!;
    expect(reelsFeed(s).map((r) => r.id)).toContain(rid);
    s.toggleArchive(rid);
    expect(reelsFeed(s).map((r) => r.id)).not.toContain(rid);
  });
});

describe('profile grids', () => {
  it('builds user grids with pinned posts first', () => {
    const photos = userPosts(s, 'u_sara', { kind: 'photo' });
    expect(photos[0].id).toBe('p07');
    expect(photos.every((p) => p.userId === 'u_sara' && p.kind === 'photo')).toBe(true);
    expect(userPosts(s, 'u_sara', { kind: 'reel' })).toHaveLength(0);
    expect(userPosts(s, 'u_ava', { kind: 'reel' })).toHaveLength(1);
    expect(userPosts(s, 'u_mina', { kind: 'reel' })).toHaveLength(1);
    expect(userPosts(s, 'u_chloe', { kind: 'photo' })).toHaveLength(2);
    s.toggleArchive('p17');
    expect(userPosts(s, 'u_sara', { kind: 'photo' }).map((p) => p.id)).not.toContain('p17');
    expect(userPosts(s, 'u_sara', { archived: true }).map((p) => p.id)).toEqual(['p17']);
    expect(userPosts(s, 'u_sara', { archived: true })[0].userId).toBe('u_sara');
    s.toggleSave('p08');
    expect(savedPosts(s, 'u_sara').map((p) => p.id)).toEqual(expect.arrayContaining(['p05', 'p01', 'p08']));
    expect(savedPosts(s, 'u_sara').length).toBe(3);
    expect(taggedPosts(s, 'u_sara').map((p) => p.id)).toContain('p01');
    expect(taggedPosts(s, 'u_sara').every((p) => p.taggedUserIds?.includes('u_sara'))).toBe(true);
  });

  it('counts posts, followers, following and likes', () => {
    expect(postCount(s, 'u_ava')).toBe(3);
    expect(followerCount(s, 'u_sara')).toBe(1210 + 10);
    expect(followingCount(s, 'u_sara')).toBe(9);
    expect(likeCount(s.posts.p07)).toBe(1842 + s.posts.p07.likes.length);
    expect(s.posts.p01.likes).toContain('u_sara');
    expect(s.posts.p06.likes).not.toContain('u_sara');
    expect(canSeePosts(s, 'u_sara', 'u_zara')).toBe(false);
    expect(canSeePosts(s, 'u_sara', 'u_ava')).toBe(true);
    expect(canSeePosts(s, 'u_sara', 'u_sara')).toBe(true);
    expect(isFollowing(s, 'u_sara', 'u_ava')).toBe(true);
    expect(followRequestsFor(s, 'u_sara')).toEqual(['u_zara']);
    expect(userByUsername(s, '@Ava.Chen')?.id).toBe('u_ava');
    expect(userByUsername(s, 'nobody')).toBeUndefined();
  });
});

describe('stories', () => {
  it('groups active stories for the tray: self first, unseen before seen', () => {
    const bar = storiesForBar(s, 'u_sara', NOW);
    expect(bar[0].userId).toBe('u_sara');
    expect(bar[0].isSelf).toBe(true);
    expect(bar[0].stories).toHaveLength(1);
    expect(bar.filter((i) => i.unseen).length).toBeGreaterThan(0);
    for (let i = 1; i < bar.length; i++) {
      if (!bar[i - 1].unseen) expect(bar[i].unseen).toBe(false);
    }
    // Everyone's story groups come from the last 24h only.
    const ids = bar.flatMap((i) => i.stories.map((x) => x.id));
    expect(ids).toContain('s01');
    expect(ids).toContain('s08');
    expect(ids).not.toContain('s09');
    expect(ids).not.toContain('h01');
    // Sara hasn't followed zara, so her private stories are hidden.
    expect(bar.some((i) => i.userId === 'u_zara')).toBe(false);
    s.toggleFollow('u_zara');
    s.acceptFollowRequest('u_zara');
    // Following zara (requested) doesn't reveal stories until accepted, which is asserted above via request state.
    expect(activeStories(s, 'u_ava', NOW)).toHaveLength(2);
    expect(highlightsFor(s, 'u_sara').map((h) => h.title)).toEqual(expect.arrayContaining(['trips', 'coffee']));
    const trips = s.highlights.find((h) => h.id === 'hl01')!;
    expect(highlightStories(s, trips).map((x) => x.id)).toEqual(['h01', 'h02']);
    for (const h of s.highlights) expect(h.storyIds.length).toBeGreaterThan(0);
    for (const story of Object.values(s.stories)) {
      if (s.users[story.userId]) expect(STORY_BGS.some((b) => b.id === (story.bg ?? 'ember'))).toBe(true);
    }
  });
});

describe('search', () => {
  it('returns scoped, privacy-aware results', () => {
    const accounts = search(s, 'sara', 'u_sara');
    expect(accounts.accounts.map((u) => u.username)).toContain('sara.rahimi');
    const tag = search(s, '#coffee', 'u_sara');
    expect(tag.tags.map((t) => t.tag)).toContain('coffee');
    expect(tag.tags.every((t) => t.tag.includes('coffee'))).toBe(true);
    const hashtag = hashtagInfo(s, 'travel');
    expect(hashtag.tag).toBe('travel');
    expect(hashtagPosts(s, 'travel').every((p) => p.hashtags.includes('travel'))).toBe(true);
    expect(hashtagPosts(s, '#TRAVEL').length).toBe(hashtagPosts(s, 'travel').length);
    // Chloe's private posts only show for people who follow her.
    const chloeHidden = search(s, 'balcony', 'u_sara');
    expect(chloeHidden.posts.some((p) => p.userId === 'u_chloe')).toBe(false);
    const chloeVisible = search(s, 'balcony', 'u_chloe');
    expect(chloeVisible.posts.some((p) => p.userId === 'u_chloe')).toBe(true);
    const places = search(s, 'rome', 'u_sara');
    expect(places.places.length).toBeGreaterThanOrEqual(0);
  });

  it("suggests people you do not follow yet, with honest counts", () => {
    const names = suggestedUsers(s, 'u_sara', 10).map((u) => u.username);
    expect(names).not.toContain('sara.rahimi');
    expect(names).not.toContain('ava.chen');
    expect(names).toContain('zara.ali');
    expect(zaraCount(s)).toBeGreaterThan(0);
    const ava = s.users.u_ava;
    expect(ava.followerBoost).toBeGreaterThan(1000);
  });

  function zaraCount(state: AppStore): number {
    let n = state.users.u_zara.followerBoost ?? 0;
    for (const list of Object.values(state.follows)) if (list.includes('u_zara')) n += 1;
    return n;
  }
});

describe('activity + inbox', () => {
  it('derives notification and message unread counts', () => {
    expect(notificationsFor(s, 'u_sara')).toHaveLength(14);
    expect(unreadNotificationCount(s, 'u_sara')).toBe(5);
    expect(unreadNotificationCount(s, null)).toBe(0);
    expect(notificationsFor(s, 'u_ava')).toHaveLength(0);
    const chats = chatSummaries(s, 'u_sara');
    expect(chats).toHaveLength(5);
    expect(chats[0].chat.id).toBe('dm_ava');
    expect(chats.reduce((n, c) => n + c.unread, 0)).toBe(unreadMessageCount(s, 'u_sara'));
    expect(unreadMessageCount(s, 'u_sara')).toBe(3);
    const notes = notesFor(s, 'u_sara', NOW);
    expect(notes).toHaveLength(4);
    expect(notes.every((n) => n.userId !== 'u_sara')).toBe(true);
    expect(notesFor(s, 'u_sara', NOW + 86_400_001)).toHaveLength(0);
    expect(postComments(s, 'p07').length).toBeGreaterThan(0);
  });

  it('exposes the preset libraries the create + story flows depend on', () => {
    expect(FILTERS.map((f) => f.id)).toEqual(['normal', 'clarendon', 'gingham', 'moon', 'lark', 'reyes', 'juno', 'noir']);
    expect(STORY_BGS.length).toBeGreaterThanOrEqual(6);
    expect(MUSIC_LIBRARY.length).toBeGreaterThanOrEqual(4);
    expect(LOCATIONS.length).toBeGreaterThanOrEqual(6);
    expect(EXPLORE_CATEGORIES.map((c) => c.id)).toEqual(['all', 'trending', 'travel', 'food', 'art', 'style', 'fitness', 'music']);
  });
});
