import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { ID, Story } from '../lib/types';
import { timeAgo } from '../lib/format';
import { mediaSrc } from '../lib/media';
import { storyBg } from '../lib/presets';
import { appStore, useApp } from '../store/useApp';
import { useUi } from '../store/uiStore';
import { toast } from '../store/uiStore';
import { storiesForBar } from '../store/selectors';
import { Avatar, SmartImage, VerifiedBadge } from './ui';
import { Icon } from './Icon';
import { cn } from '../lib/cn';
import { openUser } from '../nav/nav';

const STORY_DURATION = 5000;

interface Group {
  userId: ID;
  stories: Story[];
}

export function StoryViewer({
  userId,
  highlightId,
  initialStoryId,
}: {
  userId: ID;
  highlightId?: string;
  initialStoryId?: ID;
}) {
  const closeModal = useUi((s) => s.closeModal);
  const openModal = useUi((s) => s.openModal);
  const storiesMap = useApp((s) => s.stories);
  const usersMap = useApp((s) => s.users);
  const highlights = useApp((s) => s.highlights);
  const storyOrder = useApp((s) => s.storyOrder);
  const currentUserId = useApp((s) => s.currentUserId);

  const groups = useMemo<Group[]>(() => {
    const now = Date.now();
    if (highlightId) {
      const h = highlights.find((x) => x.id === highlightId);
      if (!h) return [];
      const stories = h.storyIds
        .map((id) => storiesMap[id])
        .filter((s): s is Story => Boolean(s) && s.userId === userId);
      return stories.length ? [{ userId, stories }] : [];
    }
    void storyOrder;
    const state = appStore.getState();
    const bar = storiesForBar(state, currentUserId ?? userId, now);
    return bar.map((item) => ({ userId: item.userId, stories: item.stories }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [highlightId, highlights, storiesMap, storyOrder, currentUserId, userId]);

  const initialGroup = Math.max(
    0,
    groups.findIndex((g) => g.userId === userId),
  );
  const initialStory = (() => {
    const g = groups[initialGroup];
    if (!g) return 0;
    if (initialStoryId) {
      const idx = g.stories.findIndex((s) => s.id === initialStoryId);
      if (idx >= 0) return idx;
    }
    return 0;
  })();

  const [groupIndex, setGroupIndex] = useState(initialGroup);
  const [storyIndex, setStoryIndex] = useState(initialStory);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [reply, setReply] = useState('');

  const group = groups[groupIndex];
  const story = group?.stories[storyIndex];
  const author = group ? usersMap[group.userId] : undefined;
  const isOwn = Boolean(currentUserId && group && group.userId === currentUserId);
  const highlight = highlightId ? highlights.find((h) => h.id === highlightId) : undefined;

  const nextStory: Story | undefined = useMemo(() => {
    if (!group) return undefined;
    if (storyIndex + 1 < group.stories.length) return group.stories[storyIndex + 1];
    const nextGroup = groups[groupIndex + 1];
    return nextGroup?.stories[0];
  }, [group, groups, groupIndex, storyIndex]);

  const goNext = useCallback(() => {
    const g = groups[groupIndex];
    if (!g) {
      closeModal();
      return;
    }
    if (storyIndex + 1 < g.stories.length) {
      setStoryIndex(storyIndex + 1);
      setProgress(0);
    } else if (groupIndex + 1 < groups.length) {
      setGroupIndex(groupIndex + 1);
      setStoryIndex(0);
      setProgress(0);
    } else {
      closeModal();
    }
  }, [closeModal, groupIndex, groups, storyIndex]);

  const goPrev = useCallback(() => {
    if (storyIndex > 0) {
      setStoryIndex(storyIndex - 1);
      setProgress(0);
      return;
    }
    if (groupIndex > 0) {
      const prev = groups[groupIndex - 1];
      setGroupIndex(groupIndex - 1);
      setStoryIndex(Math.max(0, prev.stories.length - 1));
      setProgress(0);
      return;
    }
    setProgress(0);
  }, [groupIndex, groups, storyIndex]);

  const nextRef = useRef(goNext);
  useEffect(() => {
    nextRef.current = goNext;
  }, [goNext]);

  // Mark seen + preload the next story image.
  useEffect(() => {
    if (!story) return;
    appStore.getState().markStorySeen(story.id);
    if (nextStory?.kind === 'image' && nextStory.media) {
      const img = new Image();
      img.src = mediaSrc(nextStory.media);
    }
  }, [story?.id, nextStory]);

  // Progress timer (5s per item).
  useEffect(() => {
    if (!story || paused) return;
    let raf = 0;
    const started = performance.now() - progress * STORY_DURATION;
    const tick = (t: number) => {
      const p = Math.min(1, (t - started) / STORY_DURATION);
      setProgress(p);
      if (p >= 1) {
        nextRef.current();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story?.id, paused]);

  // Keyboard controls.
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
      else if (e.key === 'ArrowRight') goNext();
      else if (e.key === 'ArrowLeft') goPrev();
      else if (e.key === ' ' && !e.repeat) {
        if ((e.target as HTMLElement | null)?.tagName === 'INPUT') return;
        e.preventDefault();
        setPaused(true);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === ' ') setPaused(false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [closeModal, goNext, goPrev]);

  // Swipe-down to dismiss.
  const swipe = useRef<{ y: number; x: number; active: boolean; dragging: boolean }>({ y: 0, x: 0, active: false, dragging: false });
  const [dragEnabled, setDragEnabled] = useState(false);

  const onRootDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('input, textarea')) return;
    swipe.current = { y: e.clientY, x: e.clientX, active: false, dragging: true };
  };
  const onRootMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = swipe.current;
    if (!s.dragging) return;
    const dy = e.clientY - s.y;
    const dx = e.clientX - s.x;
    if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
      s.active = true;
      setDragEnabled(true);
      setDragY(Math.max(0, dy));
    }
  };
  const onRootUp = () => {
    const s = swipe.current;
    if (!s.dragging) return;
    s.dragging = false;
    if (s.active) {
      if (dragY > 92) closeModal();
      else {
        setDragY(0);
        setDragEnabled(false);
      }
    }
    s.active = false;
  };

  // Tap zones with press-and-hold pause.
  const hold = useRef<{ timer: ReturnType<typeof setTimeout> | null; held: boolean; downAt: number }>({
    timer: null,
    held: false,
    downAt: 0,
  });
  const zoneDown = (zone: 'left' | 'right') => (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (swipe.current.active) return;
    hold.current.downAt = Date.now();
    hold.current.held = false;
    if (hold.current.timer) clearTimeout(hold.current.timer);
    hold.current.timer = setTimeout(() => {
      hold.current.held = true;
      setPaused(true);
    }, 180);
    void zone;
  };
  const zoneUp = (zone: 'left' | 'right') => (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (hold.current.timer) {
      clearTimeout(hold.current.timer);
      hold.current.timer = null;
    }
    if (swipe.current.active) {
      hold.current.held = false;
      return;
    }
    if (hold.current.held) {
      hold.current.held = false;
      setPaused(false);
      return;
    }
    if (Date.now() - hold.current.downAt < 400) {
      if (zone === 'left') goPrev();
      else goNext();
    }
  };
  const zoneCancel = () => {
    if (hold.current.timer) clearTimeout(hold.current.timer);
    hold.current.timer = null;
    if (hold.current.held) {
      hold.current.held = false;
      setPaused(false);
    }
  };

  useEffect(() => {
    return () => {
      if (hold.current.timer) clearTimeout(hold.current.timer);
    };
  }, []);

  if (!group || !story || !author) {
    return (
      <div className="story-viewer" role="dialog" aria-modal="true" aria-label="Stories">
        <div className="absolute inset-0 grid place-items-center p-8 text-center text-white">
          <div>
            <div className="mb-2 text-[18px] font-bold">No stories right now</div>
            <div className="mb-5 text-[14px] text-white/70">This story has expired or was removed.</div>
            <button type="button" className="btn btn-primary" onClick={closeModal}>
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  const onReply = (text: string) => {
    const body = text.trim();
    if (!body) return;
    if (isOwn) return;
    appStore.getState().replyToStory(story.id, body);
    setReply('');
    toast('Reply sent');
  };

  const onDelete = () => {
    openModal({
      type: 'confirm',
      title: 'Delete story?',
      message: "This can't be undone.",
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: () => {
        appStore.getState().deleteStory(story.id);
        useUi.getState().closeAllModals();
        toast('Story deleted');
      },
    });
  };

  const storyLabel = `Story ${storyIndex + 1} of ${group.stories.length} by ${author.username}`;

  return (
    <div
      className="story-viewer"
      role="dialog"
      aria-modal="true"
      aria-label={storyLabel}
      style={{
        transform: dragY ? `translateY(${dragY}px)` : undefined,
        opacity: dragY ? Math.max(0.4, 1 - dragY / 420) : undefined,
        transition: dragEnabled ? 'none' : 'transform .22s var(--ease-out), opacity .22s ease',
      }}
      onPointerDown={onRootDown}
      onPointerMove={onRootMove}
      onPointerUp={onRootUp}
      onPointerCancel={onRootUp}
    >
      {story.kind === 'image' && story.media ? (
        <SmartImage src={story.media} alt={story.caption || `Story by ${author.username}`} className="story-media" eager />
      ) : (
        <div className="story-text" style={{ background: storyBg(story.bg).css }}>
          {story.text}
        </div>
      )}

      <button type="button" className="story-tap left" aria-label="Previous story" onPointerDown={zoneDown('left')} onPointerUp={zoneUp('left')} onPointerCancel={zoneCancel} />
      <button type="button" className="story-tap right" aria-label="Next story" onPointerDown={zoneDown('right')} onPointerUp={zoneUp('right')} onPointerCancel={zoneCancel} />

      <div className="story-progress" aria-hidden="true">
        {group.stories.map((s, i) => (
          <div key={s.id} className="story-progress-seg">
            <div
              className="story-progress-fill"
              style={{ width: i < storyIndex ? '100%' : i === storyIndex ? `${Math.round(progress * 1000) / 10}%` : '0%' }}
            />
          </div>
        ))}
      </div>

      <div className="story-head">
        <button
          type="button"
          className="shrink-0"
          aria-label={`Open ${author.username}'s profile`}
          onClick={() => {
            closeModal();
            openUser(author.id);
          }}
        >
          <Avatar user={author} size={34} />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[14px] font-semibold">
            <span className="truncate">{author.username}</span>
            {author.isVerified ? <VerifiedBadge size={13} /> : null}
            {highlight ? <span className="truncate text-[12px] font-normal text-white/70">· {highlight.title}</span> : null}
          </div>
          <div className="text-[11.5px] text-white/70">{timeAgo(story.createdAt)}</div>
        </div>
        {isOwn ? (
          <>
            <button
              type="button"
              className="story-icon-btn"
              aria-label="Viewers"
              onClick={() => openModal({ type: 'storyViewers', storyId: story.id })}
            >
              <Icon name="eye" size={22} />
            </button>
            <button type="button" className="story-icon-btn" aria-label="Delete story" onClick={onDelete}>
              <Icon name="trash" size={21} />
            </button>
          </>
        ) : null}
        <button type="button" className="story-icon-btn" aria-label="Close stories" onClick={closeModal}>
          <Icon name="close" size={24} />
        </button>
      </div>

      {paused ? (
        <span className="pointer-events-none absolute top-1/2 left-1/2 z-[5] grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-black/40 text-white">
          <Icon name="pause" size={22} />
        </span>
      ) : null}

      <div className="story-footer">
        {isOwn ? (
          <div className="flex flex-1 items-center gap-2 text-[13px] text-white/80">
            <span className="rounded-full border border-white/30 bg-black/25 px-3 py-1.5 backdrop-blur">
              {group.stories[storyIndex]?.viewers.length ?? 0} {group.stories[storyIndex]?.viewers.length === 1 ? 'viewer' : 'viewers'}
            </span>
            <span className="truncate">Only you can see who viewed your story</span>
          </div>
        ) : (
          <>
            <input
              className="story-reply"
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onReply(reply);
                e.stopPropagation();
              }}
              placeholder={`Reply to ${author.username}…`}
              aria-label={`Reply to ${author.username}`}
              maxLength={1000}
            />
            {reply.trim() ? (
              <button type="button" className="story-icon-btn" aria-label="Send reply" onClick={() => onReply(reply)}>
                <Icon name="send" size={22} />
              </button>
            ) : null}
            <button
              type="button"
              className={cn('story-icon-btn')}
              aria-label="Send heart"
              onClick={() => onReply('❤️')}
            >
              <Icon name="heart" size={24} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
