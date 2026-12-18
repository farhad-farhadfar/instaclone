import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { appStore, useApp } from '../store/useApp';
import {
  feedPosts,
  suggestedUsers,
  unreadMessageCount,
  unreadNotificationCount,
} from '../store/selectors';
import { useUi } from '../store/uiStore';
import { openUser, useNav } from '../nav/nav';
import { StoriesBar } from '../components/StoriesBar';
import { PostCard } from '../components/PostCard';
import { Avatar, EmptyState, FollowButton, Skeleton, VerifiedBadge } from '../components/ui';
import { Icon } from '../components/Icon';
import { useScrollRestore } from '../components/useScroll';
import { cn } from '../lib/cn';
import { hapticLight } from '../lib/haptics';
import { openCreate } from '../store/uiStore';

function FeedSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="flex gap-4 border-b border-line px-4 py-3">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex w-[62px] flex-col items-center gap-2">
            <Skeleton className="h-[62px] w-[62px] rounded-full" />
            <Skeleton className="h-2.5 w-12" />
          </div>
        ))}
      </div>
      {[0, 1].map((i) => (
        <div key={i} className="border-b border-line pb-4">
          <div className="flex items-center gap-2.5 px-3 py-3">
            <Skeleton className="h-9 w-9 rounded-full" />
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-2.5 w-24" />
              <Skeleton className="h-2 w-16" />
            </div>
          </div>
          <Skeleton className="aspect-[4/5] w-full rounded-none" />
          <div className="flex gap-2 px-3 pt-3">
            <Skeleton className="h-6 w-6 rounded-full" />
            <Skeleton className="h-6 w-6 rounded-full" />
            <Skeleton className="h-6 w-6 rounded-full" />
          </div>
          <div className="flex flex-col gap-2 px-3 pt-3">
            <Skeleton className="h-2.5 w-28" />
            <Skeleton className="h-2.5 w-3/4" />
          </div>
        </div>
      ))}
    </div>
  );
}

function SuggestedCard() {
  const meId = useApp((s) => s.currentUserId);
  const usersMap = useApp((s) => s.users);
  const followsMap = useApp((s) => s.follows);
  const requestsMap = useApp((s) => s.followRequests);
  const list = useMemo(() => {
    void usersMap;
    void followsMap;
    void requestsMap;
    return suggestedUsers(appStore.getState(), meId, 3);
  }, [meId, usersMap, followsMap, requestsMap]);
  if (!list.length) return null;
  return (
    <section className="suggest-card" aria-label="Suggested for you">
      <div className="mb-1 flex items-center justify-between">
        <span className="text-[15px] font-bold">Suggested for you</span>
        <button
          type="button"
          className="text-[13px] font-semibold text-ink2"
          onClick={() => useNav.getState().switchTab('explore')}
        >
          See all
        </button>
      </div>
      {list.map((u) => (
        <div key={u.id} className="suggest-row">
          <button
            type="button"
            className="flex min-w-0 flex-1 items-center gap-3 text-left"
            onClick={() => openUser(u.id)}
          >
            <Avatar user={u} size={44} ring={!u.isPrivate} />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1 text-[14px] font-semibold">
                <span className="truncate">{u.username}</span>
                {u.isVerified ? <VerifiedBadge size={13} /> : null}
              </span>
              <span className="block truncate text-[12px] text-ink2">
                {u.isPrivate ? 'Private account' : u.name}
              </span>
            </span>
          </button>
          <FollowButton userId={u.id} size="sm" />
        </div>
      ))}
    </section>
  );
}

export function HomeScreen() {
  const meId = useApp((s) => s.currentUserId);
  const postsMap = useApp((s) => s.posts);
  const usersMap = useApp((s) => s.users);
  const followsMap = useApp((s) => s.follows);
  const hidden = useUi((s) => s.hiddenPostIds);
  const unreadNotif = useApp((s) => unreadNotificationCount(s, s.currentUserId));
  const unreadMsg = useApp((s) => unreadMessageCount(s, s.currentUserId));

  const [booting, setBooting] = useState(true);
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [, setTick] = useState(0);

  const { ref: scrollRef, onScroll } = useScrollRestore<HTMLDivElement>('home');
  const pullRef = useRef<{ active: boolean; startY: number; pulling: boolean }>({ active: false, startY: 0, pulling: false });
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setBooting(false), 260);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    return () => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
    };
  }, []);

  const feed = useMemo(() => {
    void postsMap;
    void usersMap;
    void followsMap;
    return feedPosts(appStore.getState()).filter((p) => !hidden.includes(p.id));
  }, [postsMap, usersMap, followsMap, hidden, meId]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const el = scrollRef.current;
    if (!el || el.scrollTop > 0 || refreshing) return;
    pullRef.current = { active: true, startY: e.clientY, pulling: false };
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const st = pullRef.current;
    if (!st.active) return;
    const el = scrollRef.current;
    if (!el || el.scrollTop > 0) {
      st.active = false;
      if (pull > 0) setPull(0);
      return;
    }
    const dy = e.clientY - st.startY;
    if (dy > 6) {
      st.pulling = true;
      setPull(Math.min(92, (dy - 6) * 0.5));
    }
  };

  const endPull = () => {
    const st = pullRef.current;
    if (!st.active) return;
    st.active = false;
    if (!st.pulling) {
      setPull(0);
      return;
    }
    st.pulling = false;
    if (pull > 48) {
      hapticLight();
      setRefreshing(true);
      setPull(40);
      refreshTimer.current = setTimeout(() => {
        setRefreshing(false);
        setPull(0);
        setTick((x) => x + 1);
      }, 700);
    } else {
      setPull(0);
    }
  };

  if (!meId) return null;

  return (
    <div className="screen">
      <header className="topbar">
        <div className="wordmark">
          <span className="wordmark-spark">
            <Icon name="camera" size={15} />
          </span>
          InstaClone
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="icon-btn badge-host"
            aria-label={unreadNotif ? `Activity, ${unreadNotif} unread` : 'Activity'}
            onClick={() => {
              useNav.getState().push({ name: 'activity' });
            }}
          >
            <Icon name="heart" size={25} />
            {unreadNotif > 0 ? <span className="badge-count">{unreadNotif > 99 ? '99+' : unreadNotif}</span> : null}
          </button>
          <button
            type="button"
            className="icon-btn badge-host"
            aria-label={unreadMsg ? `Messages, ${unreadMsg} unread` : 'Messages'}
            onClick={() => {
              useNav.getState().push({ name: 'messages' });
            }}
          >
            <Icon name="message" size={25} />
            {unreadMsg > 0 ? <span className="badge-count">{unreadMsg > 99 ? '99+' : unreadMsg}</span> : null}
          </button>
        </div>
      </header>

      <div
        ref={scrollRef}
        className="scroll-area"
        onScroll={onScroll}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPull}
        onPointerCancel={endPull}
      >
        <div
          className="pull-indicator"
          style={{ height: pull, transition: pullRef.current.pulling ? 'none' : 'height .22s var(--ease-out)' }}
        >
          <span className={cn('spinner', refreshing && 'spinner-lg')} style={{ transform: `rotate(${pull * 4}deg)` }} />
        </div>

        <div
          className="pb-nav"
          style={{
            transform: pull ? `translateY(${pull * 0.35}px)` : undefined,
            transition: pullRef.current.pulling ? 'none' : 'transform .22s var(--ease-out)',
          }}
        >
          {booting ? (
            <FeedSkeleton />
          ) : (
            <>
              <StoriesBar />
              {feed.length === 0 ? (
                <>
                  <SuggestedCard />
                  <EmptyState
                    icon="home"
                    title="Nothing here yet"
                    body="Follow a few people and their posts will show up here."
                    action={
                      <button type="button" className="btn btn-primary" onClick={() => openCreate('post')}>
                        Share your first post
                      </button>
                    }
                  />
                </>
              ) : (
                <>
                  {feed.slice(0, 3).map((p) => (
                    <PostCard key={p.id} postId={p.id} />
                  ))}
                  <SuggestedCard />
                  {feed.slice(3).map((p) => (
                    <PostCard key={p.id} postId={p.id} />
                  ))}
                  <div className="feed-end">
                    <span className="feed-end-icon">
                      <Icon name="check" size={24} />
                    </span>
                    <div className="text-[15px] font-semibold">You're all caught up</div>
                    <div className="text-[13px] text-ink2">You've seen all new posts from the past week.</div>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
