import { memo, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { ID } from '../lib/types';
import { formatCount } from '../lib/format';
import { mediaSrc } from '../lib/media';
import { hapticLight } from '../lib/haptics';
import { appStore, useApp } from '../store/useApp';
import { canSeePosts, likeCount } from '../store/selectors';
import { openCreate, openModal, toast, useUi } from '../store/uiStore';
import { openUser } from '../nav/nav';
import { followStatus } from '../store/selectors';
import { scheduleFollowAccepted, scheduleFollowBack } from '../lib/sim';
import { Avatar, EmptyState, VerifiedBadge } from '../components/ui';
import { Icon } from '../components/Icon';
import { cn } from '../lib/cn';

interface Burst {
  id: number;
  x: number;
  y: number;
}

function ReelFollow({ userId }: { userId: ID }) {
  const me = useApp((s) => s.currentUserId);
  const status = useApp((s) => (me ? followStatus(s, me, userId) : 'none'));
  const username = useApp((s) => s.users[userId]?.username ?? '');
  if (!me || me === userId || !username) return null;
  if (status === 'requested') {
    return (
      <span className="reel-follow active" aria-label="Follow requested">
        Requested
      </span>
    );
  }
  const following = status === 'following';
  return (
    <button
      type="button"
      className={cn('reel-follow', following && 'active')}
      aria-pressed={following}
      onClick={(e) => {
        e.stopPropagation();
        const res = appStore.getState().toggleFollow(userId);
        hapticLight();
        if (res.status === 'following') {
          toast(`Following @${username}`);
          scheduleFollowBack(appStore, userId);
        } else if (res.status === 'requested') {
          toast(`Follow request sent to @${username}`);
          scheduleFollowAccepted(appStore, userId);
        } else if (res.status === 'none') {
          toast(`Unfollowed @${username}`);
        }
      }}
    >
      {following ? 'Following' : 'Follow'}
    </button>
  );
}

const ReelItem = memo(function ReelItem({
  postId,
  active,
  muted,
}: {
  postId: ID;
  active: boolean;
  muted: boolean;
}) {
  const post = useApp((s) => s.posts[postId]);
  const author = useApp((s) => (post ? s.users[post.userId] : undefined));
  const meId = useApp((s) => s.currentUserId);
  const liked = useApp((s) => Boolean(s.currentUserId && s.posts[postId]?.likes.includes(s.currentUserId)));
  const saved = useApp((s) => Boolean(s.currentUserId && (s.saves[s.currentUserId] ?? []).includes(postId)));
  const commentsCount = useApp((s) => (s.commentsByPost[postId] ?? []).length);

  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [flash, setFlash] = useState<'play' | 'pause' | null>(null);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const burstSeq = useRef(0);
  const tap = useRef<{ t: number; x: number; y: number }>({ t: 0, x: 0, y: 0 });
  const down = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (flashTimer.current) clearTimeout(flashTimer.current);
    };
  }, []);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (active) {
      v.muted = muted;
      const p = v.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          if (mounted.current) setPlaying(true);
        }).catch(() => {
          if (mounted.current) setPlaying(false);
        });
      }
    } else {
      v.pause();
      setPlaying(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = muted;
  }, [muted]);

  useEffect(() => {
    const onVis = () => {
      const v = videoRef.current;
      if (!v) return;
      if (document.hidden) v.pause();
      else if (active) void v.play().catch(() => {});
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [active]);

  if (!post || !author) return null;

  const showFlash = (kind: 'play' | 'pause') => {
    setFlash(kind);
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => {
      if (mounted.current) setFlash(null);
    }, 650);
  };

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      void v.play().catch(() => {});
      setPlaying(true);
      showFlash('play');
    } else {
      v.pause();
      setPlaying(false);
      showFlash('pause');
    }
  };

  const doLike = () => {
    if (!meId) return;
    const wasLiked = liked;
    appStore.getState().toggleLike(postId);
    if (!wasLiked) hapticLight();
  };

  const triggerBurst = (x: number, y: number) => {
    burstSeq.current += 1;
    const id = burstSeq.current;
    setBursts((prev) => [...prev, { id, x, y }]);
    setTimeout(() => {
      if (mounted.current) setBursts((prev) => prev.filter((b) => b.id !== id));
    }, 840);
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    down.current = { x: e.clientX, y: e.clientY, moved: false };
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = down.current;
    if (!d) return;
    if (Math.abs(e.clientX - d.x) > 10 || Math.abs(e.clientY - d.y) > 10) d.moved = true;
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = down.current;
    down.current = null;
    if (d?.moved) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button, a')) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const now = Date.now();
    const last = tap.current;
    if (now - last.t < 320 && Math.abs(x - last.x) < 40 && Math.abs(y - last.y) < 40) {
      tap.current = { t: 0, x: 0, y: 0 };
      triggerBurst(x, y);
      if (!liked) doLike();
      else hapticLight();
      return;
    }
    tap.current = { t: now, x, y };
    togglePlay();
  };

  const onSave = () => {
    const nowSaved = appStore.getState().toggleSave(postId);
    hapticLight();
    toast(nowSaved ? 'Saved to your collection' : 'Removed from saved');
  };

  const mediaAlt = post.altText || post.caption || `Reel by ${author.username}`;

  return (
    <section className="reel-card" aria-label={`Reel by ${author.username}`}>
      {failed ? (
        <img src={mediaSrc(post.media[0])} alt={mediaAlt} className="reel-poster" />
      ) : (
        <video
          ref={videoRef}
          className="reel-video"
          src={mediaSrc(post.video)}
          poster={mediaSrc(post.media[0])}
          muted={muted}
          loop
          playsInline
          preload="metadata"
          aria-label={mediaAlt}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            if (v.duration > 0) setProgress(v.currentTime / v.duration);
          }}
          onEnded={() => setProgress(0)}
          onError={() => setFailed(true)}
          onClick={togglePlay}
        />
      )}

      <div
        className="absolute inset-0 z-[2]"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          down.current = null;
        }}
        aria-hidden="true"
      />
      <div className="reel-scrim" />

      {flash ? (
        <span className="reel-flash" aria-hidden="true">
          <Icon name={flash === 'play' ? 'play' : 'pause'} size={30} />
        </span>
      ) : null}

      {failed ? (
        <button
          type="button"
          className="absolute top-1/2 left-1/2 z-[4] -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/55 px-4 py-2 text-[13px] font-semibold text-white"
          onClick={() => {
            setFailed(false);
            const v = videoRef.current;
            if (v) v.load();
          }}
        >
          Tap to retry
        </button>
      ) : null}

      <div className="reel-rail">
        <button
          type="button"
          className={cn('reel-rail-btn', liked && 'liked')}
          aria-label={liked ? 'Unlike reel' : 'Like reel'}
          aria-pressed={liked}
          onClick={doLike}
        >
          <Icon name={liked ? 'heartFill' : 'heart'} size={29} />
          <span className="tabular">{formatCount(likeCount(post))}</span>
        </button>
        <button
          type="button"
          className="reel-rail-btn"
          aria-label="Comment on reel"
          onClick={() => openModal({ type: 'comments', postId })}
        >
          <Icon name="comment" size={27} />
          <span className="tabular">{formatCount(commentsCount)}</span>
        </button>
        <button
          type="button"
          className="reel-rail-btn"
          aria-label="Share reel"
          onClick={() => openModal({ type: 'share', postId })}
        >
          <Icon name="send" size={27} />
          <span>Share</span>
        </button>
        <button
          type="button"
          className="reel-rail-btn"
          aria-label={saved ? 'Remove from saved' : 'Save reel'}
          aria-pressed={saved}
          onClick={onSave}
        >
          <Icon name={saved ? 'bookmarkFill' : 'bookmark'} size={25} />
          <span>Save</span>
        </button>
        <button
          type="button"
          className="reel-rail-btn"
          aria-label="Reel options"
          onClick={() => openModal({ type: 'options', postId })}
        >
          <Icon name="more" size={22} />
        </button>
      </div>

      <div className="reel-info">
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="flex min-w-0 items-center gap-2 text-left"
            aria-label={`Open ${author.username}'s profile`}
            onClick={() => openUser(author.id)}
          >
            <Avatar user={author} size={32} />
            <span className="flex min-w-0 items-center gap-1 text-[14px] font-semibold">
              <span className="truncate">{author.username}</span>
              {author.isVerified ? <VerifiedBadge size={13} /> : null}
            </span>
          </button>
          <ReelFollow userId={author.id} />
        </div>
        {post.caption ? (
          <div className="mt-2 text-[13.5px] leading-snug line-clamp-3" style={{ textShadow: '0 1px 6px rgba(0,0,0,.5)' }}>
            {post.caption}
          </div>
        ) : null}
        {post.music ? (
          <div className="reel-music">
            <Icon name="music" size={14} />
            <span className="marquee">
              {post.music.title} · {post.music.artist}
            </span>
          </div>
        ) : null}
      </div>

      <div className="reel-progress" aria-hidden="true">
        <div className="reel-progress-fill" style={{ width: `${Math.round(progress * 1000) / 10}%` }} />
      </div>

      {bursts.map((b) => (
        <span key={b.id} className="heart-burst" style={{ left: b.x, top: b.y, zIndex: 5 }}>
          <Icon name="heartFill" />
        </span>
      ))}

      {active && !playing && !failed ? (
        <span className="reel-paused" aria-hidden="true">
          <Icon name="play" size={26} />
        </span>
      ) : null}
    </section>
  );
});

export function ReelsScreen() {
  const meId = useApp((s) => s.currentUserId);
  const postsMap = useApp((s) => s.posts);
  const usersMap = useApp((s) => s.users);
  const followsMap = useApp((s) => s.follows);
  const hidden = useUi((s) => s.hiddenPostIds);
  const [active, setActive] = useState(0);
  const [muted, setMuted] = useState(true);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef(0);

  const reels = useMemo(() => {
    void postsMap;
    void usersMap;
    void followsMap;
    const state = appStore.getState();
    return Object.values(state.posts)
      .filter(
        (p) =>
          p.kind === 'reel' &&
          !p.archived &&
          !hidden.includes(p.id) &&
          canSeePosts(state, meId, p.userId),
      )
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [postsMap, usersMap, followsMap, hidden, meId]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  if (!meId) return null;

  const onScroll = () => {
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      const el = scrollerRef.current;
      if (!el) return;
      const idx = Math.round(el.scrollTop / Math.max(1, el.clientHeight));
      if (idx !== active) setActive(idx);
    });
  };

  return (
    <div className="reels-screen">
      <div ref={scrollerRef} className="reels-scroller" onScroll={onScroll}>
        {reels.length === 0 ? (
          <div className="grid h-full place-items-center">
            <EmptyState
              icon="reels"
              title="No reels yet"
              body="Record your first reel and it plays right here, offline."
              action={
                <button type="button" className="btn btn-aurora" onClick={() => openCreate('reel')}>
                  Create reel
                </button>
              }
            />
          </div>
        ) : (
          reels.map((r, i) => (
            <ReelItem key={r.id} postId={r.id} active={i === active} muted={muted} />
          ))
        )}
      </div>

      <div className="reel-head">
        <span className="reel-title">Reels</span>
        <div className="flex items-center gap-1">
          {reels.length > 0 ? (
            <button
              type="button"
              className="icon-btn"
              style={{ color: '#fff' }}
              aria-label={muted ? 'Unmute reels' : 'Mute reels'}
              onClick={() => setMuted((m) => !m)}
            >
              <Icon name={muted ? 'mute' : 'volume'} size={24} />
            </button>
          ) : null}
          <button
            type="button"
            className="icon-btn"
            style={{ color: '#fff' }}
            aria-label="Record a reel"
            onClick={() => openCreate('reel')}
          >
            <Icon name="camera" size={25} />
          </button>
        </div>
      </div>
    </div>
  );
}
