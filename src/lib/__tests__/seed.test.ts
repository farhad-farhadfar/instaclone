import { describe, expect, it } from 'vitest';
import { buildSeedData, DEMO_USER_ID, defaultSettings } from '../seed';
import { sha256Hex, hashPassword } from '../sha256';
import { activeStories } from '../../store/selectors';
import type { AppData, ID } from '../types';

const NOW = Date.now();
const HOUR = 3_600_000;

function allPostRefs(data: AppData): string[] {
  const refs: string[] = [];
  for (const p of Object.values(data.posts)) {
    refs.push(...p.media);
    if (p.video) refs.push(p.video);
  }
  for (const s of Object.values(data.stories)) if (s.media) refs.push(s.media);
  return refs;
}

describe('hashPassword', () => {
  it('matches the known SHA-256 vector', () => {
    expect(sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(sha256Hex('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  });

  it('hashes with the username salt', () => {
    const a = hashPassword('demo1234', 'sara.rahimi');
    const b = hashPassword('demo1234', 'sara.rahimi');
    const c = hashPassword('demo1234', 'ava.chen');
    expect(a).toHaveLength(64);
    expect(a).toBe(b);
    expect(a).not.toBe(c);
  });
});

describe('buildSeedData', () => {
  it('is deterministic for a fixed clock', () => {
    expect(JSON.stringify(buildSeedData(NOW))).toBe(JSON.stringify(buildSeedData(NOW)));
  });

  it('creates the full demo world', () => {
    const data = buildSeedData(NOW);
    expect(Object.keys(data.users)).toHaveLength(12);
    const photos = Object.values(data.posts).filter((p) => p.kind === 'photo');
    const reels = Object.values(data.posts).filter((p) => p.kind === 'reel');
    expect(photos).toHaveLength(26);
    expect(reels).toHaveLength(4);
    expect(Object.keys(data.chats)).toHaveLength(5);
    expect(Object.values(data.notes)).toHaveLength(4);
    expect(data.highlights).toHaveLength(5);
    expect(data.notifications.length).toBeGreaterThanOrEqual(12);
    expect(Object.values(data.stories).length).toBeGreaterThanOrEqual(10);
    expect(data.followRequests.u_sara).toEqual(['u_zara']);
    expect(data.sessionUserIds).toHaveLength(0);
    expect(data.currentUserId).toBeNull();
    expect(data.settings).toEqual(defaultSettings());
  });

  it('starts on the auth screens (nobody logged in)', () => {
    const data = buildSeedData(NOW);
    expect(data.currentUserId).toBeNull();
    expect(data.sessionUserIds).toEqual([]);
    expect(data.users[DEMO_USER_ID].username).toBe('sara.rahimi');
    expect(data.users[DEMO_USER_ID].isDemo).toBe(true);
  });

  it('has a populated feed for the demo user', () => {
    const data = buildSeedData(NOW);
    data.currentUserId = DEMO_USER_ID;
    data.sessionUserIds = [DEMO_USER_ID];
    const following = new Set(data.follows[DEMO_USER_ID]);
    const feed = Object.values(data.posts).filter(
      (p) => p.kind === 'photo' && !p.archived && (p.userId === DEMO_USER_ID || following.has(p.userId)),
    );
    expect(feed.length).toBeGreaterThan(15);
    const pinned = feed.filter((p) => p.userId === DEMO_USER_ID && p.pinned);
    expect(pinned).toHaveLength(1);
  });

  it('keeps stories fresh and archive stories expired', () => {
    const data = buildSeedData(NOW);
    expect(activeStories(data, 'u_sara', NOW)).toHaveLength(1);
    expect(activeStories(data, 'u_ava', NOW)).toHaveLength(2);
    expect(activeStories(data, 'u_elena', NOW)).toHaveLength(0);
    expect(Object.keys(data.stories).length).toBeGreaterThan(8);
  });

  it('has referential integrity across every relation', () => {
    const data = buildSeedData(NOW);
    const userExists = (id: ID) => Boolean(data.users[id]);
    for (const [id, p] of Object.entries(data.posts)) {
      expect(id, 'post key matches id').toBe(p.id);
      expect(userExists(p.userId)).toBe(true);
      expect(p.media.length).toBeGreaterThan(0);
      expect(p.media.length).toBeLessThanOrEqual(5);
      for (const m of p.media) expect(m.startsWith('/media/seed/')).toBe(true);
      if (p.kind === 'reel') expect(p.video?.startsWith('/media/seed/videos/')).toBe(true);
      for (const l of p.likes) expect(userExists(l)).toBe(true);
      for (const l of p.likes) expect(l).not.toBe(p.userId);
      for (const t of p.taggedUserIds ?? []) expect(userExists(t)).toBe(true);
      if (p.userId === 'u_chloe' || p.userId === 'u_zara') expect(data.users[p.userId].isPrivate).toBe(true);
    }
    for (const [postId, ids] of Object.entries(data.commentsByPost)) {
      expect(data.posts[postId]).toBeTruthy();
      expect(ids.length).toBeGreaterThan(0);
      for (const id of ids) {
        const c = data.comments[id];
        expect(c).toBeTruthy();
        expect(c.postId).toBe(postId);
        expect(userExists(c.userId)).toBe(true);
        expect(c.text.length).toBeGreaterThan(0);
        expect(c.createdAt).toBeGreaterThanOrEqual(data.posts[postId].createdAt);
        for (const l of c.likes) expect(userExists(l)).toBe(true);
      }
    }
    for (const s of Object.values(data.stories)) {
      expect(userExists(s.userId)).toBe(true);
      if (s.kind === 'image') expect(s.media ?? '').toMatch(/^\/media\/seed\/stories\/.+\.jpg$/);
      if (s.kind === 'text') expect((s.text ?? '').length).toBeGreaterThan(0);
      for (const v of s.viewers) expect(userExists(v)).toBe(true);
      for (const v of s.viewers) expect(v).not.toBe(s.userId);
    }
    for (const h of data.highlights) {
      expect(userExists(h.userId)).toBe(true);
      expect(h.storyIds.length).toBeGreaterThan(0);
      for (const sid of h.storyIds) {
        expect(data.stories[sid]).toBeTruthy();
        expect(data.stories[sid].userId).toBe(h.userId);
      }
    }
    for (const c of Object.values(data.chats)) {
      expect(c.participantIds).toHaveLength(2);
      for (const id of c.participantIds) expect(userExists(id)).toBe(true);
      for (const id of data.messagesByChat[c.id] ?? []) {
        const m = data.messages[id];
        expect(m).toBeTruthy();
        expect(m.chatId).toBe(c.id);
        expect(c.participantIds).toContain(m.senderId);
        if (m.postId) expect(data.posts[m.postId]).toBeTruthy();
      }
    }
    for (const [userId, n] of Object.entries(data.notes)) {
      expect(n.userId).toBe(userId);
      expect(userExists(userId)).toBe(true);
      expect(n.text.length).toBeLessThanOrEqual(60);
    }
    for (const [follower, list] of Object.entries(data.follows)) {
      expect(userExists(follower)).toBe(true);
      for (const t of list) {
        expect(userExists(t)).toBe(true);
        expect(t).not.toBe(follower);
      }
    }
    for (const [savedBy, list] of Object.entries(data.saves)) {
      expect(userExists(savedBy)).toBe(true);
      for (const pid of list) expect(data.posts[pid]).toBeTruthy();
    }
    for (const n of data.notifications) {
      expect(userExists(n.userId)).toBe(true);
      expect(userExists(n.actorId)).toBe(true);
      expect(n.actorId).not.toBe(n.userId);
      if (n.postId) expect(data.posts[n.postId]).toBeTruthy();
      if (n.storyId) expect(data.stories[n.storyId]).toBeTruthy();
      if (n.commentId) expect(data.comments[n.commentId]).toBeTruthy();
    }
    for (const p of Object.values(data.posts)) {
      expect(p.createdAt).toBeLessThanOrEqual(NOW);
      expect(p.createdAt).toBeGreaterThan(NOW - 20 * 24 * HOUR);
    }
    const likes = Object.values(data.posts).reduce((n, p) => n + p.likes.length, 0);
    expect(likes).toBeGreaterThan(100);
  });

  it('partitions media refs into bundled files (manifest check)', async () => {
    // The manifest is written by the build script; every ref in the seed must exist.
    const { existsSync } = await import('node:fs');
    const path = await import('node:path');
    const root = path.resolve(process.cwd(), 'public');
    const data = buildSeedData(NOW);
    const refs = allPostRefs(data);
    const missing = refs.filter((r) => !r.startsWith('media:') && !existsSync(path.join(root, r)));
    expect(missing).toEqual([]);
  });
});
