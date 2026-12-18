import type { AppStoreApi } from '../store/appStore';
import type { ID } from './types';

const timers = new Set<ReturnType<typeof setTimeout>>();

function later(fn: () => void, ms: number): void {
  const t = setTimeout(() => {
    timers.delete(t);
    try {
      fn();
    } catch {
      // A simulation timer must never break the app.
    }
  }, ms);
  timers.add(t);
}

export function cancelSimulations(): void {
  for (const t of timers) clearTimeout(t);
  timers.clear();
}

function pickRandom<T>(list: T[]): T | null {
  if (!list.length) return null;
  return list[Math.floor(Math.random() * list.length)];
}

function otherUsers(store: AppStoreApi, exclude: ID[]): ID[] {
  const s = store.getState();
  return Object.values(s.users)
    .map((u) => u.id)
    .filter((id) => !exclude.includes(id));
}

const ENGAGEMENT_COMMENTS = [
  'this is so good 🔥',
  'the light here!!',
  'okay this made my day',
  'need to go here',
  'obsessed 😍',
  'frame this one',
  'you always find the best spots',
  'saving this',
];

const STORY_VIEWERS = ['u_ava', 'u_liam', 'u_mina', 'u_noah', 'u_samira', 'u_arman', 'u_elena', 'u_kian', 'u_theo'];

/** After the current user shares a post, a few people like and comment on it a moment later. */
export function schedulePostEngagement(store: AppStoreApi, postId: ID): void {
  const s = store.getState();
  const post = s.posts[postId];
  const me = s.currentUserId;
  if (!post || !me) return;
  const candidates = otherUsers(store, [me]);
  const followers = candidates.filter((id) => (s.follows[id] ?? []).includes(me));
  const pool = followers.length ? followers : candidates;
  const likers = pool.slice(0, 3);
  likers.forEach((actorId, i) => {
    later(() => {
      const st = store.getState();
      if (!st.posts[postId] || st.currentUserId !== me) return;
      st.simulateLike(postId, actorId);
    }, 1700 + i * 850);
  });
  const commenter = pool[likers.length % Math.max(1, pool.length)];
  const text = pickRandom(ENGAGEMENT_COMMENTS);
  if (commenter && text) {
    later(() => {
      const st = store.getState();
      if (!st.posts[postId] || st.currentUserId !== me) return;
      st.simulateComment(postId, commenter, text);
    }, 3800);
  }
}

/** A new story gets a couple of viewers to make the viewers sheet feel alive. */
export function scheduleStoryViewers(store: AppStoreApi, storyId: ID): void {
  const s = store.getState();
  const me = s.currentUserId;
  if (!s.stories[storyId] || !me) return;
  const viewers = STORY_VIEWERS.filter((id) => id !== me && s.users[id]).slice(0, 3);
  viewers.forEach((viewerId, i) => {
    later(() => {
      const st = store.getState();
      if (st.currentUserId !== me) return;
      st.simulateStoryView(storyId, viewerId);
    }, 1400 + i * 1100);
  });
}

/** When you follow a public account, they often follow back a moment later. */
export function scheduleFollowBack(store: AppStoreApi, targetId: ID): void {
  const s = store.getState();
  const me = s.currentUserId;
  if (!me) return;
  later(() => {
    const st = store.getState();
    if (st.currentUserId !== me) return;
    if (!st.users[targetId]) return;
    if (!(st.follows[me] ?? []).includes(targetId)) return;
    st.simulateFollow(targetId, me);
  }, 2400);
}

/** When you request to follow a private account, they accept a moment later. */
export function scheduleFollowAccepted(store: AppStoreApi, targetId: ID): void {
  const s = store.getState();
  const me = s.currentUserId;
  if (!me) return;
  later(() => {
    const st = store.getState();
    if (st.currentUserId !== me) return;
    st.simulateAcceptFollowRequest(me, targetId);
  }, 2600);
}

/** When your account turns private, one person asks to follow you. */
export function scheduleIncomingFollowRequest(store: AppStoreApi): void {
  const s = store.getState();
  const me = s.currentUserId;
  if (!me) return;
  later(() => {
    const st = store.getState();
    if (st.currentUserId !== me) return;
    const user = st.users[me];
    if (!user?.isPrivate) return;
    const followBacks = Object.values(st.users).filter((u) => u.id !== me && (st.follows[u.id] ?? []).includes(me));
    const pending = st.followRequests[me] ?? [];
    const alreadyFollowingMe = new Set([...followBacks.map((u) => u.id), ...pending]);
    const candidate = otherUsers(store, [me]).find((id) => !alreadyFollowingMe.has(id));
    if (candidate) st.simulateFollowRequest(candidate, me);
  }, 1600);
}

const REPLIES_QUESTION = ['honestly? yes 😄', "haha I think so — let's do it", 'good question, I have no idea 😅', 'yes!! waiting for you'];
const REPLIES_DEFAULT = ['haha exactly', "omg stop 😂", 'okay deal', 'love that', "I'm in", 'say less', 'that is so true', 'send it over!'];
const REPLIES_THANKS = ['anytime! 🤍', 'of course!', 'you got it'];
const REPLIES_GREETING = ['hey! 👋', 'hi!! how are you?', 'heyy 👋'];

/** Picks a short, context-flavoured reply for the chat simulation. */
export function replyFor(message: string): string {
  const text = message.trim().toLowerCase();
  const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];
  if (/(thank|thx|merci|thanks)/.test(text)) return pick(REPLIES_THANKS);
  if (/^(hi|hey|hello|salam|yo)\b/.test(text)) return pick(REPLIES_GREETING);
  if (text.endsWith('?')) return pick(REPLIES_QUESTION);
  if (/(love|obsessed|amazing|cute|so good|nice)/.test(text)) return pick(['right?! 😍', 'I know!!', 'ugh thank you 🤍']);
  return pick(REPLIES_DEFAULT);
}
