import { useEffect, useMemo, useRef, useState } from 'react';
import type { Highlight, ID } from '../lib/types';
import { formatCount } from '../lib/format';
import { filterCss } from '../lib/presets';
import { appStore, useApp } from '../store/useApp';
import {
  activeStories,
  canSeePosts,
  followerCount,
  followingCount,
  highlightsFor,
  savedPosts,
  taggedPosts,
  userPosts,
} from '../store/selectors';
import { openCreate, openModal, toast } from '../store/uiStore';
import { openPost, useNav } from '../nav/nav';
import { Avatar, EmptyState, FollowButton, SmartImage, VerifiedBadge } from '../components/ui';
import { Icon } from '../components/Icon';
import { useScrollRestore } from '../components/useScroll';
import { copyText } from '../components/Sheets';
import { cn } from '../lib/cn';

type ProfileTab = 'posts' | 'reels' | 'tagged' | 'saved';

function ProfileTile({ postId }: { postId: ID }) {
  const post = useApp((s) => s.posts[postId]);
  if (!post) return null;
  return (
    <button
      type="button"
      className="grid-tile"
      onClick={() => openPost(postId)}
      aria-label={post.caption || 'Open post'}
    >
      <SmartImage src={post.media[0]} alt="" style={{ filter: filterCss(post.filter) }} />
      {post.pinned ? (
        <span className="tile-pin">
          <Icon name="pin" size={14} />
        </span>
      ) : null}
      {post.kind === 'reel' ? (
        <span className="tile-glyph">
          <Icon name="reels" size={15} />
        </span>
      ) : post.media.length > 1 ? (
        <span className="tile-glyph">
          <Icon name="grid" size={13} />
        </span>
      ) : null}
    </button>
  );
}

function HighlightItem({
  highlight,
  editable,
  onOpen,
}: {
  highlight: Highlight;
  editable: boolean;
  onOpen: () => void;
}) {
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fired = useRef(false);
  const clear = () => {
    if (hold.current) {
      clearTimeout(hold.current);
      hold.current = null;
    }
  };
  useEffect(() => clear, []);
  return (
    <button
      type="button"
      className="highlight-item"
      aria-label={`${highlight.title} highlight${editable ? '. Hold to delete.' : ''}`}
      onPointerDown={() => {
        fired.current = false;
        clear();
        if (!editable) return;
        hold.current = setTimeout(() => {
          fired.current = true;
          openModal({
            type: 'confirm',
            title: `Delete “${highlight.title}”?`,
            message: 'The highlight goes away, your stories stay in the archive.',
            confirmLabel: 'Delete',
            danger: true,
            onConfirm: () => {
              appStore.getState().deleteHighlight(highlight.id);
              toast('Highlight deleted');
            },
          });
        }, 520);
      }}
      onPointerUp={clear}
      onPointerLeave={clear}
      onPointerCancel={clear}
      onClick={() => {
        if (fired.current) {
          fired.current = false;
          return;
        }
        onOpen();
      }}
    >
      <span className="highlight-ring">
        <span className="inner">
          <SmartImage src={highlight.cover} alt="" />
        </span>
      </span>
      <span className="highlight-name">{highlight.title}</span>
    </button>
  );
}

export function ProfileScreen({ userId }: { userId?: ID }) {
  const meId = useApp((s) => s.currentUserId);
  const targetId = userId ?? meId ?? '';
  const isOwn = Boolean(meId && targetId === meId);
  const user = useApp((s) => s.users[targetId]);
  const postsMap = useApp((s) => s.posts);
  const usersMap = useApp((s) => s.users);
  const followsMap = useApp((s) => s.follows);
  const savesMap = useApp((s) => s.saves);
  const highlightsAll = useApp((s) => s.highlights);
  const storiesMap = useApp((s) => s.stories);
  const storyOrder = useApp((s) => s.storyOrder);
  const [tab, setTab] = useState<ProfileTab>('posts');
  const { ref: scrollRef, onScroll } = useScrollRestore<HTMLDivElement>(`profile:${targetId}`);

  const stats = useMemo(() => {
    void postsMap;
    if (!targetId) return { posts: 0, followers: 0, following: 0 };
    const state = appStore.getState();
    return {
      posts: userPosts(state, targetId, { kind: 'all' }).length,
      followers: followerCount(state, targetId),
      following: followingCount(state, targetId),
    };
  }, [targetId, postsMap, followsMap, usersMap]);

  const highlights = useMemo(() => {
    void highlightsAll;
    return highlightsFor(appStore.getState(), targetId);
  }, [targetId, highlightsAll]);

  const canSee = useMemo(() => {
    void followsMap;
    return canSeePosts(appStore.getState(), meId, targetId);
  }, [meId, targetId, followsMap, usersMap]);

  const hasStory = useMemo(() => {
    void storiesMap;
    void storyOrder;
    if (!targetId) return false;
    const now = Date.now();
    const list = activeStories(appStore.getState(), targetId, now);
    if (!list.length) return false;
    if (targetId === meId) return true;
    return list.some((s) => !meId || !s.viewers.includes(meId));
  }, [targetId, meId, storiesMap, storyOrder]);

  const grid = useMemo(() => {
    void postsMap;
    void savesMap;
    if (!targetId) return [];
    const state = appStore.getState();
    if (tab === 'posts') return userPosts(state, targetId, { kind: 'photo' });
    if (tab === 'reels') return userPosts(state, targetId, { kind: 'reel' });
    if (tab === 'tagged') return taggedPosts(state, targetId);
    return savedPosts(state, targetId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, targetId, postsMap, followsMap, savesMap, meId, usersMap]);

  if (!meId || !user) {
    return (
      <div className="screen">
        <header className="topbar compact">
          <button type="button" className="icon-btn -ml-2" aria-label="Go back" onClick={() => useNav.getState().pop()}>
            <Icon name="chevronLeft" size={26} />
          </button>
          <div className="topbar-title">Profile</div>
          <span />
        </header>
        <div className="scroll-area">
          <EmptyState icon="users" title="This account isn't here" body="It may have been removed." />
        </div>
      </div>
    );
  }

  const shareProfile = async () => {
    const ok = await copyText(`instaclone://user/${user.username}`);
    toast(ok ? 'Profile link copied' : 'Could not copy the link');
  };

  const openStory = () => {
    if (!hasStory) {
      if (isOwn) openCreate('story');
      return;
    }
    openModal({ type: 'storyViewer', userId: user.id });
  };

  const messageUser = () => {
    const chatId = appStore.getState().getOrCreateChat(user.id);
    if (chatId) useNav.getState().push({ name: 'chat', chatId });
  };

  return (
    <div className="screen">
      <header className="topbar compact">
        {isOwn ? (
          <div className="flex min-w-0 items-center gap-1">
            <span className="topbar-title truncate">
              <span className="truncate">{user.username}</span>
              {user.isVerified ? <VerifiedBadge size={14} /> : null}
            </span>
          </div>
        ) : (
          <div className="flex min-w-0 items-center gap-1">
            <button
              type="button"
              className="icon-btn -ml-2"
              aria-label="Go back"
              onClick={() => useNav.getState().pop()}
            >
              <Icon name="chevronLeft" size={26} />
            </button>
            <span className="topbar-title truncate">
              <span className="truncate">{user.username}</span>
              {user.isVerified ? <VerifiedBadge size={14} /> : null}
            </span>
          </div>
        )}
        <div className="flex items-center gap-1">
          {isOwn ? (
            <>
              <button
                type="button"
                className="icon-btn"
                aria-label="New post"
                onClick={() => openCreate('post')}
              >
                <Icon name="plus" size={25} />
              </button>
              <button
                type="button"
                className="icon-btn"
                aria-label="Settings"
                onClick={() => useNav.getState().push({ name: 'settings' })}
              >
                <Icon name="menu" size={25} />
              </button>
            </>
          ) : (
            <button type="button" className="icon-btn" aria-label="Share profile" onClick={shareProfile}>
              <Icon name="share" size={22} />
            </button>
          )}
        </div>
      </header>

      <div ref={scrollRef} className="scroll-area" onScroll={onScroll}>
        <div className="pb-nav">
          <div className="profile-head">
            <div className="flex items-center gap-5">
              <button
                type="button"
                className="shrink-0 rounded-full"
                aria-label={hasStory ? `Open ${user.username}'s story` : isOwn ? 'Add to your story' : user.username}
                onClick={openStory}
              >
                <Avatar user={user} size={86} ring={hasStory} seen={false} />
              </button>
              <div className="flex flex-1 items-center justify-around">
                <button
                  type="button"
                  className="stat"
                  onClick={() => setTab('posts')}
                  aria-label={`${stats.posts} posts`}
                >
                  <span className="stat-num tabular">{formatCount(stats.posts)}</span>
                  <span className="stat-label">posts</span>
                </button>
                <button
                  type="button"
                  className="stat"
                  aria-label={`${stats.followers} followers`}
                  onClick={() =>
                    useNav.getState().push({ name: 'followers', userId: user.id, tab: 'followers' })
                  }
                >
                  <span className="stat-num tabular">{formatCount(stats.followers)}</span>
                  <span className="stat-label">followers</span>
                </button>
                <button
                  type="button"
                  className="stat"
                  aria-label={`${stats.following} following`}
                  onClick={() =>
                    useNav.getState().push({ name: 'followers', userId: user.id, tab: 'following' })
                  }
                >
                  <span className="stat-num tabular">{formatCount(stats.following)}</span>
                  <span className="stat-label">following</span>
                </button>
              </div>
            </div>

            <div className="mt-3">
              <div className="flex items-center gap-1.5 text-[14px] font-semibold">
                <span>{user.name}</span>
                {user.isVerified ? <VerifiedBadge size={14} /> : null}
                {user.isPrivate ? <Icon name="lock" size={13} className="text-ink2" /> : null}
              </div>
              {user.pronouns ? <div className="text-[13px] text-ink2">{user.pronouns}</div> : null}
              {user.bio ? (
                <div className="mt-0.5 text-[14px] leading-snug whitespace-pre-wrap">{user.bio}</div>
              ) : null}
              {user.website ? (
                <button
                  type="button"
                  className="mt-1 text-[14px] font-semibold text-accent"
                  onClick={() => toast('Links open on the web in a later version.')}
                >
                  {user.website}
                </button>
              ) : null}
            </div>

            <div className="mt-3.5 flex items-stretch gap-2">
              {isOwn ? (
                <>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm grow"
                    onClick={() => useNav.getState().push({ name: 'editProfile' })}
                  >
                    Edit profile
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm grow" onClick={shareProfile}>
                    Share profile
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    aria-label="Add to your story"
                    onClick={() => openCreate('story')}
                  >
                    <Icon name="plus" size={18} />
                  </button>
                </>
              ) : (
                <>
                  <FollowButton userId={user.id} size="md" className="flex-1" />
                  <button type="button" className="btn btn-secondary flex-1" onClick={messageUser}>
                    Message
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ width: 44, padding: 0 }}
                    aria-label="Discover people"
                    onClick={() => useNav.getState().switchTab('explore')}
                  >
                    <Icon name="userPlus" size={20} />
                  </button>
                </>
              )}
            </div>
          </div>

          {highlights.length > 0 || isOwn ? (
            <div className="highlights-row" aria-label="Story highlights">
              {isOwn ? (
                <button
                  type="button"
                  className="highlight-item"
                  aria-label="New highlight"
                  onClick={() => openModal({ type: 'newHighlight' })}
                >
                  <span className="highlight-ring">
                    <span className="inner text-ink2">
                      <Icon name="plus" size={26} />
                    </span>
                  </span>
                  <span className="highlight-name">New</span>
                </button>
              ) : null}
              {highlights.map((h) => (
                <HighlightItem
                  key={h.id}
                  highlight={h}
                  editable={isOwn}
                  onOpen={() =>
                    openModal({ type: 'storyViewer', userId: h.userId, highlightId: h.id })
                  }
                />
              ))}
            </div>
          ) : null}

          <div className="seg-tabs" role="tablist" aria-label="Profile tabs">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'posts'}
              aria-label="Posts"
              className={cn('seg-tab', tab === 'posts' && 'active')}
              onClick={() => setTab('posts')}
            >
              <Icon name="grid" size={20} />
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'reels'}
              aria-label="Reels"
              className={cn('seg-tab', tab === 'reels' && 'active')}
              onClick={() => setTab('reels')}
            >
              <Icon name="reels" size={20} />
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'tagged'}
              aria-label="Tagged"
              className={cn('seg-tab', tab === 'tagged' && 'active')}
              onClick={() => setTab('tagged')}
            >
              <Icon name="tag" size={20} />
            </button>
            {isOwn ? (
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'saved'}
                aria-label="Saved"
                className={cn('seg-tab', tab === 'saved' && 'active')}
                onClick={() => setTab('saved')}
              >
                <Icon name="bookmark" size={20} />
              </button>
            ) : null}
          </div>

          {!canSee ? (
            <div className="flex flex-col items-center gap-2.5 px-8 py-12 text-center">
              <span className="empty-state-icon">
                <Icon name="lock" size={28} />
              </span>
              <div className="text-[17px] font-bold">This account is private</div>
              <div className="max-w-[280px] text-[14px] leading-snug text-ink2">
                Follow this account to see their photos and reels.
              </div>
              <FollowButton userId={user.id} size="md" className="mt-2" />
            </div>
          ) : grid.length === 0 ? (
            tab === 'saved' ? (
              <EmptyState
                icon="bookmark"
                title="No saved posts yet"
                body="Tap the bookmark on any post and it lands here, only for you."
              />
            ) : tab === 'reels' ? (
              <EmptyState
                icon="reels"
                title="No reels yet"
                body={isOwn ? 'Record your first reel and it shows up here.' : 'When they share a reel, you’ll see it here.'}
                action={
                  isOwn ? (
                    <button type="button" className="btn btn-primary" onClick={() => openCreate('reel')}>
                      Create reel
                    </button>
                  ) : undefined
                }
              />
            ) : tab === 'tagged' ? (
              <EmptyState
                icon="tag"
                title="No tagged posts yet"
                body={isOwn ? 'When people tag you in their posts, they’ll show up here.' : 'Photos they’re tagged in will show up here.'}
              />
            ) : (
              <EmptyState
                icon="image"
                title={isOwn ? 'Share your first photo' : 'No posts yet'}
                body={
                  isOwn
                    ? 'Your grid is waiting. Post a photo and it shows up here.'
                    : 'When they post a photo, you’ll see it here.'
                }
                action={
                  isOwn ? (
                    <button type="button" className="btn btn-primary" onClick={() => openCreate('post')}>
                      New post
                    </button>
                  ) : undefined
                }
              />
            )
          ) : (
            <div className="grid-3">
              {grid.map((p) => (
                <ProfileTile key={p.id} postId={p.id} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

