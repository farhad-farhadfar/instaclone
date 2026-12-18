import { memo, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import type { ID } from '../lib/types';
import { formatCount, timeAgo, tokenizeCaption, clampText } from '../lib/format';
import { filterCss } from '../lib/presets';
import { hapticLight } from '../lib/haptics';
import { appStore, useApp } from '../store/useApp';
import { likeCount, userByUsername } from '../store/selectors';
import { openModal, toast } from '../store/uiStore';
import { openHashtag, openPost, openUser, useNav } from '../nav/nav';
import { Avatar, SmartImage, VerifiedBadge } from './ui';
import { CommentRow } from './CommentRow';
import { Icon } from './Icon';
import { cn } from '../lib/cn';

interface Burst {
  id: number;
  x: number;
  y: number;
}

function CaptionText({
  text,
  expanded,
  detail,
  onToggle,
  onHashtag,
  onMention,
}: {
  text: string;
  expanded: boolean;
  detail: boolean;
  onToggle: () => void;
  onHashtag: (tag: string) => void;
  onMention: (username: string) => void;
}) {
  const limit = 110;
  const truncated = !detail && !expanded && text.length > limit;
  const shown = truncated ? clampText(text, limit) : text;
  const tokens = useMemo(() => tokenizeCaption(shown), [shown]);
  return (
    <>
      {tokens.map((t, i) => {
        if (t.type === 'hashtag') {
          return (
            <button
              key={i}
              type="button"
              className="font-medium text-ink"
              onClick={(e) => {
                e.stopPropagation();
                onHashtag(t.value);
              }}
            >
              #{t.value}
            </button>
          );
        }
        if (t.type === 'mention') {
          return (
            <button
              key={i}
              type="button"
              className="font-medium text-accent"
              onClick={(e) => {
                e.stopPropagation();
                onMention(t.value);
              }}
            >
              @{t.value}
            </button>
          );
        }
        return <span key={i}>{t.value}</span>;
      })}
      {truncated ? (
        <>
          …{' '}
          <button type="button" className="caption-toggle" onClick={onToggle}>
            more
          </button>
        </>
      ) : null}
    </>
  );
}

function CommentPreview({ commentId }: { commentId: ID }) {
  const comment = useApp((s) => s.comments[commentId]);
  const author = useApp((s) => (comment ? s.users[comment.userId] : undefined));
  if (!comment || !author) return null;
  return (
    <div className="comment-line">
      <button type="button" className="username shrink-0" onClick={() => openUser(author.id)}>
        {author.username}
      </button>
      <span className="min-w-0 break-words">{comment.text}</span>
    </div>
  );
}

export interface PostCardProps {
  postId: ID;
  detail?: boolean;
}

export const PostCard = memo(function PostCard({ postId, detail = false }: PostCardProps) {
  const post = useApp((s) => s.posts[postId]);
  const authorId = post?.userId ?? '';
  const author = useApp((s) => s.users[authorId]);
  const meId = useApp((s) => s.currentUserId);
  const me = useApp((s) => (meId ? s.users[meId] : undefined));
  const liked = useApp((s) => Boolean(meId && s.currentUserId && s.posts[postId]?.likes.includes(meId)));
  const saved = useApp((s) => Boolean(meId && (s.saves[meId] ?? []).includes(postId)));
  const commentIds = useApp((s) => s.commentsByPost[postId]);
  const commentsMap = useApp((s) => s.comments);

  const [expanded, setExpanded] = useState(false);
  const [slide, setSlide] = useState(0);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const burstSeq = useRef(0);
  const lastTap = useRef<{ t: number; x: number; y: number }>({ t: 0, x: 0, y: 0 });
  const downRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mounted = useRef(true);
  const carouselRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (openTimer.current) clearTimeout(openTimer.current);
    };
  }, []);

  const comments = useMemo(
    () =>
      (commentIds ?? [])
        .map((id) => commentsMap[id])
        .filter((c): c is NonNullable<typeof c> => Boolean(c))
        .sort((a, b) => a.createdAt - b.createdAt),
    [commentIds, commentsMap],
  );

  const triggerBurst = useCallback((x: number, y: number) => {
    burstSeq.current += 1;
    const id = burstSeq.current;
    setBursts((prev) => [...prev, { id, x, y }]);
    setTimeout(() => {
      if (mounted.current) setBursts((prev) => prev.filter((b) => b.id !== id));
    }, 840);
  }, []);

  const doLike = useCallback(() => {
    if (!meId) return;
    appStore.getState().toggleLike(postId);
    hapticLight();
  }, [meId, postId]);

  const onMediaPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    downRef.current = { x: e.clientX, y: e.clientY, moved: false };
  };

  const onMediaPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = downRef.current;
    if (!d) return;
    if (Math.abs(e.clientX - d.x) > 10 || Math.abs(e.clientY - d.y) > 10) d.moved = true;
  };

  const onMediaPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = downRef.current;
    downRef.current = null;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (d?.moved) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const now = Date.now();
    const last = lastTap.current;
    if (now - last.t < 320 && Math.abs(x - last.x) < 40 && Math.abs(y - last.y) < 40) {
      lastTap.current = { t: 0, x: 0, y: 0 };
      if (openTimer.current) {
        clearTimeout(openTimer.current);
        openTimer.current = null;
      }
      triggerBurst(x, y);
      if (!liked) doLike();
      else hapticLight();
      return;
    }
    lastTap.current = { t: now, x, y };
    if (!detail) {
      if (openTimer.current) clearTimeout(openTimer.current);
      openTimer.current = setTimeout(() => {
        openTimer.current = null;
        openPost(postId);
      }, 320);
    }
  };

  const onCarouselScroll = () => {
    const el = carouselRef.current;
    if (!el || el.clientWidth === 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    if (idx !== slide) setSlide(idx);
  };

  if (!post || !author) return null;

  const totalLikes = likeCount(post);
  const isReel = post.kind === 'reel';
  const showAllComments = detail;
  const previewComments = showAllComments ? [] : comments.slice(-2);

  const onSave = () => {
    const nowSaved = appStore.getState().toggleSave(postId);
    hapticLight();
    toast(nowSaved ? 'Saved to your collection' : 'Removed from saved');
  };

  const onHashtag = (tag: string) => openHashtag(tag);
  const onMention = (username: string) => {
    const u = userByUsername(appStore.getState(), username);
    if (u) openUser(u.id);
  };

  const mediaAlt = post.altText || post.caption || `Photo by ${author.username}`;
  const filterStyle: CSSProperties = { filter: filterCss(post.filter) };

  return (
    <article className="post" aria-label={`Post by ${author.username}`}>
      <div className="post-head">
        <button
          type="button"
          className="shrink-0 rounded-full"
          aria-label={`Open ${author.username}'s profile`}
          onClick={() => openUser(author.id)}
        >
          <Avatar user={author} size={34} />
        </button>
        <div className="post-head-meta">
          <div className="post-head-line">
            <button type="button" onClick={() => openUser(author.id)} className="truncate">
              {author.username}
            </button>
            {author.isVerified ? <VerifiedBadge size={13} /> : null}
          </div>
          <div className="post-head-sub">
            {post.location ? post.location : timeAgo(post.createdAt)}
          </div>
        </div>
        <button
          type="button"
          className="icon-btn"
          aria-label="Post options"
          onClick={() => openModal({ type: 'options', postId })}
        >
          <Icon name="more" size={22} />
        </button>
      </div>

      <div
        className={cn('post-media aspect-45')}
        onPointerDown={onMediaPointerDown}
        onPointerMove={onMediaPointerMove}
        onPointerUp={onMediaPointerUp}
        onPointerCancel={() => {
          downRef.current = null;
        }}
        aria-label={detail ? mediaAlt : `${mediaAlt}. Double tap to like.`}
      >
        {post.media.length > 1 ? (
          <>
            <div className="carousel" ref={carouselRef} onScroll={onCarouselScroll}>
              {post.media.map((m, i) => (
                <div className="carousel-item" key={`${m}-${i}`}>
                  <SmartImage
                    src={m}
                    alt={mediaAlt}
                    style={filterStyle}
                    eager={detail || i === 0}
                  />
                </div>
              ))}
            </div>
            <span className="pill-count tabular">
              {slide + 1}/{post.media.length}
            </span>
            <div className="carousel-dots" aria-hidden="true">
              {post.media.map((_, i) => (
                <span key={i} className={cn('carousel-dot', i === slide && 'active')} />
              ))}
            </div>
          </>
        ) : (
          <SmartImage src={post.media[0]} alt={mediaAlt} style={filterStyle} eager={detail} />
        )}

        {isReel ? (
          <button
            type="button"
            className="absolute inset-0 z-[3] grid place-items-center"
            aria-label="Open reels"
            onClick={(e) => {
              e.stopPropagation();
              useNav.getState().switchTab('reels');
            }}
            onPointerUp={(e) => e.stopPropagation()}
          >
            <span className="grid h-14 w-14 place-items-center rounded-full bg-black/55 text-white backdrop-blur">
              <Icon name="play" size={26} />
            </span>
            <span className="pill-count" style={{ top: 'auto', bottom: 12, right: 12 }}>
              Reel
            </span>
          </button>
        ) : null}

        {bursts.map((b) => (
          <span key={b.id} className="heart-burst" style={{ left: b.x, top: b.y }}>
            <Icon name="heartFill" />
          </span>
        ))}
      </div>

      <div className="post-actions">
        <button
          type="button"
          className={cn('action-btn', liked && 'liked')}
          aria-label={liked ? 'Unlike' : 'Like'}
          aria-pressed={liked}
          onClick={doLike}
        >
          <span key={String(liked)} className={liked ? 'like-pop' : undefined}>
            <Icon name={liked ? 'heartFill' : 'heart'} size={25} />
          </span>
        </button>
        <button
          type="button"
          className="action-btn"
          aria-label="Comment"
          onClick={() => openModal({ type: 'comments', postId })}
        >
          <Icon name="comment" size={25} />
        </button>
        <button
          type="button"
          className="action-btn"
          aria-label="Share"
          onClick={() => openModal({ type: 'share', postId })}
        >
          <Icon name="send" size={25} />
        </button>
        <span className="spacer" />
        <button
          type="button"
          className={cn('action-btn', saved && 'saved')}
          aria-label={saved ? 'Remove from saved' : 'Save'}
          aria-pressed={saved}
          onClick={onSave}
        >
          <span key={String(saved)} className={saved ? 'like-pop' : undefined}>
            <Icon name={saved ? 'bookmarkFill' : 'bookmark'} size={25} />
          </span>
        </button>
      </div>

      <div className="like-count">
        {post.hideLikes ? 'Likes hidden' : totalLikes > 0 ? `${formatCount(totalLikes)} likes` : 'Be the first to like this'}
      </div>

      {post.caption ? (
        <div className="post-caption">
          <button type="button" className="username" onClick={() => openUser(author.id)}>
            {author.username}
          </button>{' '}
          <CaptionText
            text={post.caption}
            expanded={expanded || detail}
            detail={detail}
            onToggle={() => setExpanded(true)}
            onHashtag={onHashtag}
            onMention={onMention}
          />
        </div>
      ) : null}

      {!showAllComments ? (
        <>
          {comments.length > 2 ? (
            <button
              type="button"
              className="view-comments"
              onClick={() => openModal({ type: 'comments', postId })}
            >
              View all {comments.length} comments
            </button>
          ) : null}
          {previewComments.map((c) => (
            <CommentPreview key={c.id} commentId={c.id} />
          ))}
          <button
            type="button"
            className="add-comment"
            onClick={() => openModal({ type: 'comments', postId })}
          >
            {me ? <Avatar user={me} size={26} /> : null}
            <span className="add-comment-input faint text-left">Add a comment…</span>
          </button>
        </>
      ) : (
        <div className="border-t border-line px-4 pt-2 pb-1">
          <div className="mb-1 text-[12px] font-semibold tracking-[0.04em] text-ink3 uppercase">
            Comments{comments.length ? ` · ${comments.length}` : ''}
          </div>
          {comments.length === 0 ? (
            <div className="py-3 text-[14px] text-ink2">No comments yet. Start the conversation.</div>
          ) : (
            comments.map((c) => (
              <CommentRow
                key={c.id}
                commentId={c.id}
                canDelete={c.userId === meId || post.userId === meId}
              />
            ))
          )}
        </div>
      )}

      <time
        className="post-time"
        dateTime={new Date(post.createdAt).toISOString()}
        title={new Date(post.createdAt).toLocaleString()}
      >
        {timeAgo(post.createdAt)} ago
      </time>
    </article>
  );
});
