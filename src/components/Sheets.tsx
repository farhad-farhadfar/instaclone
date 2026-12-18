import { useEffect, useMemo, useRef, useState } from 'react';
import type { ID, MusicTrack, User } from '../lib/types';
import { timeAgo } from '../lib/format';
import { hapticLight } from '../lib/haptics';
import { capturePhoto, pickImages, storeImageBlob } from '../lib/media';
import { LOCATIONS, MUSIC_LIBRARY, STORY_BGS, storyBg } from '../lib/presets';
import { scheduleStoryViewers } from '../lib/sim';
import { appStore, useApp } from '../store/useApp';
import { ownNote } from '../store/selectors';
import { toast, useUi } from '../store/uiStore';
import { openPost, openUser, useNav } from '../nav/nav';
import { Avatar, EmptyState, Sheet, SmartImage, VerifiedBadge } from './ui';
import { CommentRow } from './CommentRow';
import { Icon } from './Icon';
import { StoryViewer } from './StoryViewer';
import { cn } from '../lib/cn';

function copyText(text: string): Promise<boolean> {
  return (async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // fall through to the legacy path
    }
    try {
      const el = document.createElement('textarea');
      el.value = text;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      const ok = document.execCommand('copy');
      el.remove();
      return ok;
    } catch {
      return false;
    }
  })();
}

/* ---------------- Comments ---------------- */

function CommentsSheet({ postId }: { postId: ID }) {
  const closeModal = useUi((s) => s.closeModal);
  const post = useApp((s) => s.posts[postId]);
  const meId = useApp((s) => s.currentUserId);
  const me = useApp((s) => (meId ? s.users[meId] : undefined));
  const commentIds = useApp((s) => s.commentsByPost[postId]);
  const commentsMap = useApp((s) => s.comments);
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 140);
    return () => clearTimeout(t);
  }, []);

  const comments = useMemo(
    () =>
      (commentIds ?? [])
        .map((id) => commentsMap[id])
        .filter((c): c is NonNullable<typeof c> => Boolean(c))
        .sort((a, b) => a.createdAt - b.createdAt),
    [commentIds, commentsMap],
  );

  if (!post) return null;

  const send = () => {
    const id = appStore.getState().addComment(postId, text);
    if (!id) return;
    setText('');
    hapticLight();
    requestAnimationFrame(() => endRef.current?.scrollIntoView({ block: 'end' }));
  };

  return (
    <Sheet
      title={`Comments${comments.length ? ` · ${comments.length}` : ''}`}
      onClose={closeModal}
      footer={
        <div className="chat-bar" style={{ borderTop: '1px solid var(--line)' }}>
          {me ? <Avatar user={me} size={32} /> : null}
          <input
            ref={inputRef}
            className="chat-input"
            style={{ minHeight: 42, paddingTop: 10, paddingBottom: 10 }}
            placeholder="Add a comment…"
            aria-label="Add a comment"
            value={text}
            maxLength={500}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                send();
              }
            }}
          />
          <button
            type="button"
            className="btn-link px-2 py-2"
            disabled={!text.trim()}
            style={{ opacity: text.trim() ? 1 : 0.4 }}
            onClick={send}
          >
            Post
          </button>
        </div>
      }
    >
      {comments.length === 0 ? (
        <EmptyState icon="comment" title="No comments yet" body="Start the conversation." />
      ) : (
        <div>
          {comments.map((c) => (
            <CommentRow
              key={c.id}
              commentId={c.id}
              canDelete={c.userId === meId || post.userId === meId}
            />
          ))}
          <div ref={endRef} />
        </div>
      )}
    </Sheet>
  );
}

/* ---------------- Share ---------------- */

function ShareSheet({ postId }: { postId: ID }) {
  const closeModal = useUi((s) => s.closeModal);
  const me = useApp((s) => s.currentUserId);
  const usersMap = useApp((s) => s.users);
  const followsMap = useApp((s) => s.follows);
  const post = useApp((s) => s.posts[postId]);
  const [sent, setSent] = useState<Record<string, boolean>>({});

  const users = useMemo(() => {
    if (!me) return [];
    const following = new Set(followsMap[me] ?? []);
    return Object.values(usersMap)
      .filter((u) => u.id !== me)
      .sort(
        (a, b) =>
          Number(following.has(b.id)) - Number(following.has(a.id)) ||
          (b.followerBoost ?? 0) - (a.followerBoost ?? 0),
      );
  }, [me, usersMap, followsMap]);

  if (!post) return null;

  const sendTo = (userId: ID) => {
    const chatId = appStore.getState().getOrCreateChat(userId);
    if (!chatId) return;
    appStore.getState().sendMessage(chatId, {
      kind: post.kind === 'reel' ? 'reel' : 'post',
      postId,
    });
    setSent((s) => ({ ...s, [userId]: true }));
    hapticLight();
    toast(`Sent to @${usersMap[userId]?.username ?? 'friend'}`);
  };

  const onCopy = async () => {
    const ok = await copyText(`instaclone://post/${postId}`);
    toast(ok ? 'Link copied' : 'Could not copy the link');
    closeModal();
  };

  return (
    <Sheet title="Share" onClose={closeModal}>
      {users.length === 0 ? (
        <EmptyState icon="users" title="No one to send to yet" body="Follow someone and they'll show up here." />
      ) : (
        <div className="sheet-grid-4">
          {users.slice(0, 12).map((u) => (
            <button
              key={u.id}
              type="button"
              className={cn('sheet-user-pick', sent[u.id] && 'selected')}
              onClick={() => sendTo(u.id)}
            >
              <span className="avatar-wrap">
                <Avatar user={u} size={56} />
              </span>
              <span className="name">{u.username}</span>
              <span className="h-4 text-[11px] font-semibold text-accent">{sent[u.id] ? 'Sent' : ''}</span>
            </button>
          ))}
        </div>
      )}
      <hr className="divider my-3" />
      <button type="button" className="sheet-row" onClick={onCopy}>
        <span className="sheet-row-icon">
          <Icon name="copy" size={20} />
        </span>
        <span className="grow text-left">Copy link</span>
      </button>
      <button
        type="button"
        className="sheet-row"
        onClick={() => {
          closeModal();
          openPost(postId);
        }}
      >
        <span className="sheet-row-icon">
          <Icon name="link" size={20} />
        </span>
        <span className="grow text-left">Open post</span>
      </button>
    </Sheet>
  );
}

/* ---------------- Post options ---------------- */

function PostOptionsSheet({ postId }: { postId: ID }) {
  const closeModal = useUi((s) => s.closeModal);
  const openModal = useUi((s) => s.openModal);
  const hidePost = useUi((s) => s.hidePost);
  const post = useApp((s) => s.posts[postId]);
  const me = useApp((s) => s.currentUserId);
  const author = useApp((s) => (post ? s.users[post.userId] : undefined));
  const following = useApp((s) => Boolean(post && me && (s.follows[me] ?? []).includes(post.userId)));
  if (!post || !author || !me) return null;
  const isOwn = post.userId === me;

  const onDelete = () => {
    openModal({
      type: 'confirm',
      title: 'Delete post?',
      message: "This can't be undone.",
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: () => {
        const snapshot = appStore.getState().deletePost(postId);
        useUi.getState().closeAllModals();
        const stack = useNav.getState().stack;
        if (stack[stack.length - 1]?.name === 'post') useNav.getState().pop();
        toast('Post deleted', {
          actionLabel: 'Undo',
          onAction: () => {
            if (snapshot) {
              appStore.getState().restorePost(snapshot);
              toast('Post restored');
            }
          },
        });
      },
    });
  };

  const row = (icon: Parameters<typeof Icon>[0]['name'], label: string, onClick: () => void, danger = false) => (
    <button type="button" className={cn('sheet-row', danger && 'danger')} onClick={onClick}>
      <span className="sheet-row-icon">
        <Icon name={icon} size={20} />
      </span>
      <span className="grow text-left">{label}</span>
    </button>
  );

  return (
    <Sheet onClose={closeModal}>
      {isOwn ? (
        <>
          {row('pin', post.pinned ? 'Unpin from profile' : 'Pin to profile', () => {
            appStore.getState().togglePin(postId);
            toast(post.pinned ? 'Unpinned from profile' : 'Pinned to profile');
            closeModal();
          })}
          {row('edit', 'Edit caption', () => openModal({ type: 'editCaption', postId }))}
          {row('archive', post.archived ? 'Show on profile' : 'Archive post', () => {
            appStore.getState().toggleArchive(postId);
            toast(post.archived ? 'Post unarchived' : 'Post archived');
            closeModal();
          })}
          {row('trash', 'Delete post', onDelete, true)}
        </>
      ) : (
        <>
          {row('eyeOff', 'Not interested', () => {
            hidePost(postId);
            toast('Hidden from your feed');
            closeModal();
          })}
          {following
            ? row('userPlus', `Unfollow @${author.username}`, () => {
                appStore.getState().toggleFollow(author.id);
                toast(`Unfollowed @${author.username}`);
                closeModal();
              })
            : null}
          {row('flag', 'Report', () => {
            toast('Reported. Reports stay on this device.');
            closeModal();
          })}
        </>
      )}
    </Sheet>
  );
}

/* ---------------- Edit caption ---------------- */

function EditCaptionSheet({ postId }: { postId: ID }) {
  const closeModal = useUi((s) => s.closeModal);
  const post = useApp((s) => s.posts[postId]);
  const [caption, setCaption] = useState(post?.caption ?? '');
  if (!post) return null;
  const onSave = () => {
    appStore.getState().updateCaption(postId, caption);
    useUi.getState().closeAllModals();
    toast('Caption updated');
  };
  return (
    <Sheet
      title="Edit caption"
      onClose={closeModal}
      footer={
        <div className="px-4 pb-4">
          <button type="button" className="btn btn-primary btn-block" onClick={onSave}>
            Save
          </button>
        </div>
      }
    >
      <textarea
        className="input"
        rows={5}
        maxLength={2200}
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        placeholder="Write a caption…"
        aria-label="Caption"
        autoFocus
      />
      <div className="char-count mt-1">
        {caption.length}/2,200
      </div>
    </Sheet>
  );
}

/* ---------------- Confirm ---------------- */

function ConfirmSheet({
  title,
  message,
  confirmLabel = 'Confirm',
  danger = false,
  onConfirm,
}: {
  title: string;
  message?: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
}) {
  const closeModal = useUi((s) => s.closeModal);
  return (
    <Sheet onClose={closeModal}>
      <div className="px-1 pt-2 pb-2 text-center">
        <div className="text-[17px] font-bold">{title}</div>
        {message ? <div className="mt-1.5 text-[14px] leading-relaxed text-ink2">{message}</div> : null}
      </div>
      <div className="mt-3 flex flex-col gap-2">
        <button
          type="button"
          className={cn('btn btn-block', danger ? 'btn-danger-solid' : 'btn-primary')}
          onClick={() => {
            closeModal();
            onConfirm();
          }}
        >
          {confirmLabel}
        </button>
        <button type="button" className="btn btn-secondary btn-block" onClick={closeModal}>
          Cancel
        </button>
      </div>
    </Sheet>
  );
}

/* ---------------- Accounts ---------------- */

function AccountSwitcherSheet() {
  const closeModal = useUi((s) => s.closeModal);
  const usersMap = useApp((s) => s.users);
  const currentId = useApp((s) => s.currentUserId);
  const sessionIds = useApp((s) => s.sessionUserIds);
  const accounts = useMemo(
    () => sessionIds.map((id) => usersMap[id]).filter((u): u is User => Boolean(u)),
    [sessionIds, usersMap],
  );

  const onSwitch = (id: ID) => {
    if (id === currentId) {
      closeModal();
      return;
    }
    appStore.getState().switchAccount(id);
    useUi.getState().closeAllModals();
    useNav.getState().reset();
    hapticLight();
    toast(`Switched to @${usersMap[id]?.username ?? ''}`);
  };

  return (
    <Sheet title="Switch account" onClose={closeModal}>
      {accounts.map((u) => (
        <button key={u.id} type="button" className="sheet-row" onClick={() => onSwitch(u.id)}>
          <Avatar user={u} size={44} />
          <span className="min-w-0 flex-1 text-left">
            <span className="block truncate text-[15px] font-semibold">{u.username}</span>
            <span className="block truncate text-[12.5px] text-ink2">{u.name}</span>
          </span>
          {u.id === currentId ? <Icon name="check" size={20} /> : null}
        </button>
      ))}
      <button
        type="button"
        className="sheet-row"
        onClick={() => {
          useUi.getState().closeAllModals();
          appStore.getState().startAddAccount();
        }}
      >
        <span className="sheet-row-icon">
          <Icon name="userPlus" size={20} />
        </span>
        <span className="grow text-left">Add account</span>
      </button>
    </Sheet>
  );
}

/* ---------------- New message ---------------- */

function NewMessageSheet() {
  const closeModal = useUi((s) => s.closeModal);
  const me = useApp((s) => s.currentUserId);
  const usersMap = useApp((s) => s.users);
  const followsMap = useApp((s) => s.follows);
  const users = useMemo(() => {
    if (!me) return [];
    const following = new Set(followsMap[me] ?? []);
    return Object.values(usersMap)
      .filter((u) => u.id !== me)
      .sort(
        (a, b) =>
          Number(following.has(b.id)) - Number(following.has(a.id)) ||
          (b.followerBoost ?? 0) - (a.followerBoost ?? 0),
      );
  }, [me, usersMap, followsMap]);
  if (!me) return null;
  const start = (userId: ID) => {
    const chatId = appStore.getState().getOrCreateChat(userId);
    if (!chatId) return;
    useUi.getState().closeAllModals();
    useNav.getState().push({ name: 'chat', chatId });
  };
  return (
    <Sheet title="New message" onClose={closeModal}>
      {users.map((u) => (
        <button key={u.id} type="button" className="sheet-row" onClick={() => start(u.id)}>
          <Avatar user={u} size={44} />
          <span className="min-w-0 flex-1 text-left">
            <span className="flex items-center gap-1 text-[15px] font-semibold">
              <span className="truncate">{u.username}</span>
              {u.isVerified ? <VerifiedBadge size={13} /> : null}
            </span>
            <span className="block truncate text-[12.5px] text-ink2">{u.name}</span>
          </span>
          <Icon name="send" size={20} />
        </button>
      ))}
    </Sheet>
  );
}

/* ---------------- Location / Music pickers ---------------- */

function LocationSheet({ current, onPick }: { current?: string; onPick: (location: string) => void }) {
  const closeModal = useUi((s) => s.closeModal);
  const choose = (loc: string) => {
    onPick(loc);
    closeModal();
  };
  return (
    <Sheet title="Add location" onClose={closeModal}>
      <button type="button" className="sheet-row" onClick={() => choose('')}>
        <span className="sheet-row-icon">
          <Icon name="close" size={18} />
        </span>
        <span className="grow text-left">Don't add location</span>
        {!current ? <Icon name="check" size={18} /> : null}
      </button>
      {LOCATIONS.map((loc) => (
        <button key={loc} type="button" className="sheet-row" onClick={() => choose(loc)}>
          <span className="sheet-row-icon">
            <Icon name="pin" size={20} />
          </span>
          <span className="grow text-left">{loc}</span>
          {current === loc ? <Icon name="check" size={18} /> : null}
        </button>
      ))}
    </Sheet>
  );
}

function MusicSheet({ current, onPick }: { current?: string; onPick: (music: MusicTrack) => void }) {
  const closeModal = useUi((s) => s.closeModal);
  return (
    <Sheet title="Add music" onClose={closeModal}>
      {MUSIC_LIBRARY.map((track) => (
        <button
          key={track.title}
          type="button"
          className="sheet-row"
          onClick={() => {
            onPick(track);
            closeModal();
          }}
        >
          <span className="sheet-row-icon">
            <Icon name="music" size={20} />
          </span>
          <span className="grow text-left">
            <span className="block text-[15px] font-semibold">{track.title}</span>
            <span className="block text-[12.5px] text-ink2">{track.artist}</span>
          </span>
          {current === track.title ? <Icon name="check" size={18} /> : null}
        </button>
      ))}
    </Sheet>
  );
}

/* ---------------- Story viewers ---------------- */

function StoryViewersSheet({ storyId }: { storyId: ID }) {
  const closeModal = useUi((s) => s.closeModal);
  const story = useApp((s) => s.stories[storyId]);
  const usersMap = useApp((s) => s.users);
  if (!story) return null;
  const viewers = story.viewers.map((id) => usersMap[id]).filter((u): u is User => Boolean(u));
  return (
    <Sheet title={`Viewers · ${viewers.length}`} onClose={closeModal}>
      {viewers.length === 0 ? (
        <EmptyState icon="eye" title="No viewers yet" body="Only you can see who viewed your story." />
      ) : (
        viewers.map((u) => (
          <button
            key={u.id}
            type="button"
            className="sheet-row"
            onClick={() => {
              useUi.getState().closeAllModals();
              openUser(u.id);
            }}
          >
            <Avatar user={u} size={44} />
            <span className="min-w-0 flex-1 text-left">
              <span className="block truncate text-[15px] font-semibold">{u.username}</span>
              <span className="block truncate text-[12.5px] text-ink2">{u.name}</span>
            </span>
          </button>
        ))
      )}
    </Sheet>
  );
}

/* ---------------- New highlight ---------------- */

function NewHighlightSheet() {
  const closeModal = useUi((s) => s.closeModal);
  const me = useApp((s) => s.currentUserId);
  const storiesMap = useApp((s) => s.stories);
  const storyOrder = useApp((s) => s.storyOrder);
  const [title, setTitle] = useState('');
  const [selected, setSelected] = useState<ID[]>([]);

  const myStories = useMemo(
    () =>
      storyOrder
        .map((id) => storiesMap[id])
        .filter((s): s is NonNullable<typeof s> => Boolean(s) && s.userId === me)
        .slice(0, 24),
    [storyOrder, storiesMap, me],
  );

  if (!me) return null;

  const toggle = (id: ID) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const onAdd = () => {
    const ids = myStories.filter((s) => selected.includes(s.id)).map((s) => s.id);
    const first = myStories.find((s) => s.id === ids[0]);
    if (!first) return;
    const cover = first.media ?? `/media/seed/posts/${['sunset', 'coast', 'latte'][ids.length % 3]}.jpg`;
    const id = appStore.getState().createHighlight(title, cover, ids);
    if (!id) {
      toast('Add a title and pick at least one story');
      return;
    }
    useUi.getState().closeAllModals();
    toast('Highlight added');
  };

  return (
    <Sheet
      title="New highlight"
      onClose={closeModal}
      footer={
        <div className="px-4 pb-4">
          <button
            type="button"
            className="btn btn-primary btn-block"
            disabled={!title.trim() || selected.length === 0}
            onClick={onAdd}
          >
            Add highlight
          </button>
        </div>
      }
    >
      <div className="field mb-3">
        <label className="field-label" htmlFor="highlight-title">
          Title
        </label>
        <input
          id="highlight-title"
          className="input"
          value={title}
          maxLength={20}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Trips, coffee, friends…"
        />
      </div>
      {myStories.length === 0 ? (
        <EmptyState icon="sparkle" title="No stories to add" body="Share a story first, then save it into a highlight." />
      ) : (
        <div className="grid grid-cols-3 gap-[2px]">
          {myStories.map((s) => {
            const active = selected.includes(s.id);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => toggle(s.id)}
                aria-pressed={active}
                aria-label={`Story from ${timeAgo(s.createdAt)} ago`}
                className="relative aspect-square overflow-hidden rounded-md bg-surf"
                style={{ outline: active ? '2px solid var(--accent)' : 'none', outlineOffset: -2 }}
              >
                {s.kind === 'image' && s.media ? (
                  <SmartImage src={s.media} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span
                    className="grid h-full w-full place-items-center p-2 text-center text-[12px] font-semibold text-white"
                    style={{ background: storyBg(s.bg).css }}
                  >
                    {s.text}
                  </span>
                )}
                {active ? (
                  <span className="absolute top-1.5 right-1.5 grid h-5 w-5 place-items-center rounded-full bg-accent text-white">
                    <Icon name="check" size={12} />
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      )}
    </Sheet>
  );
}

/* ---------------- Create story (quick) ---------------- */

function CreateStorySheet() {
  const closeModal = useUi((s) => s.closeModal);
  const [mode, setMode] = useState<'image' | 'text'>('image');
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState('');
  const [bg, setBg] = useState(STORY_BGS[0].id);

  const pickFromGallery = async () => {
    setBusy(true);
    try {
      const blobs = await pickImages(1);
      if (blobs[0]) {
        const ref = await storeImageBlob(blobs[0]);
        setPicked(ref);
      }
    } finally {
      setBusy(false);
    }
  };

  const takePhoto = async () => {
    setBusy(true);
    try {
      const blob = await capturePhoto();
      if (blob) {
        const ref = await storeImageBlob(blob);
        setPicked(ref);
      }
    } finally {
      setBusy(false);
    }
  };

  const share = () => {
    let id: ID | null = null;
    if (mode === 'image') {
      if (!picked) return;
      id = appStore.getState().createStory({ kind: 'image', media: picked });
    } else {
      if (!text.trim()) return;
      id = appStore.getState().createStory({ kind: 'text', text, bg });
    }
    if (!id) {
      toast("Couldn't share that story");
      return;
    }
    scheduleStoryViewers(appStore, id);
    hapticLight();
    useUi.getState().closeAllModals();
    toast('Added to your story');
  };

  return (
    <Sheet
      title="Add to story"
      onClose={closeModal}
      footer={
        <div className="px-4 pb-4">
          <button
            type="button"
            className="btn btn-primary btn-block"
            disabled={mode === 'image' ? !picked : !text.trim()}
            onClick={share}
          >
            Share to story
          </button>
        </div>
      }
    >
      <div className="pill-tabs mb-3">
        <button type="button" className={cn('pill-tab', mode === 'image' && 'active')} onClick={() => setMode('image')}>
          Photo
        </button>
        <button type="button" className={cn('pill-tab', mode === 'text' && 'active')} onClick={() => setMode('text')}>
          Text
        </button>
      </div>

      {mode === 'image' ? (
        <div className="flex flex-col gap-3">
          <div className="media-drop">
            {picked ? (
              <SmartImage src={picked} alt="Story preview" />
            ) : (
              <>
                <Icon name="image" size={30} />
                <span className="text-[13.5px]">Pick a photo for your story</span>
              </>
            )}
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn btn-secondary btn-sm grow" onClick={pickFromGallery} disabled={busy}>
              <Icon name="image" size={18} /> Gallery
            </button>
            <button type="button" className="btn btn-secondary btn-sm grow" onClick={takePhoto} disabled={busy}>
              <Icon name="camera" size={18} /> Camera
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div
            className="grid min-h-[220px] place-items-center rounded-2xl p-6 text-center text-[22px] font-bold text-white"
            style={{ background: storyBg(bg).css }}
          >
            {text.trim() || 'Write something…'}
          </div>
          <textarea
            className="input"
            rows={3}
            maxLength={200}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Add text to your story"
            aria-label="Story text"
          />
          <div className="bg-swatch-row">
            {STORY_BGS.map((b) => (
              <button
                key={b.id}
                type="button"
                className={cn('bg-swatch', bg === b.id && 'active')}
                style={{ background: b.css }}
                aria-label={b.name}
                aria-pressed={bg === b.id}
                onClick={() => setBg(b.id)}
              />
            ))}
          </div>
        </div>
      )}
    </Sheet>
  );
}


/* ---------------- Note editor ---------------- */

function NoteSheet() {
  const closeModal = useUi((s) => s.closeModal);
  const meId = useApp((s) => s.currentUserId);
  const notesMap = useApp((s) => s.notes);
  const existing = useMemo(() => {
    void notesMap;
    return ownNote(appStore.getState(), meId, Date.now());
  }, [meId, notesMap]);
  const [text, setText] = useState(existing?.text ?? '');

  if (!meId) return null;

  const share = () => {
    const body = text.trim();
    if (!body) return;
    appStore.getState().setNote(body);
    hapticLight();
    closeModal();
    toast('Note shared');
  };

  const remove = () => {
    appStore.getState().setNote('');
    closeModal();
    toast('Note removed');
  };

  return (
    <Sheet
      title="Your note"
      onClose={closeModal}
      footer={
        <div className="flex flex-col gap-2 px-4 pb-4">
          <button type="button" className="btn btn-primary btn-block" disabled={!text.trim()} onClick={share}>
            Share note
          </button>
          {existing ? (
            <button type="button" className="btn btn-danger btn-block" onClick={remove}>
              Delete note
            </button>
          ) : null}
        </div>
      }
    >
      <div className="text-[13.5px] leading-relaxed text-ink2">
        Notes disappear after 24 hours. Only people you follow can tap your bubble to reply.
      </div>
      <div className="mt-3">
        <input
          className="input"
          value={text}
          maxLength={60}
          onChange={(e) => setText(e.target.value)}
          placeholder="Share a note…"
          aria-label="Note"
          autoFocus
          onKeyDown={(e) => {
            if (e.key === 'Enter') share();
          }}
        />
        <div className="char-count mt-1">{text.length}/60</div>
      </div>
    </Sheet>
  );
}

/* ---------------- Modal host ---------------- */

export function ModalHost() {
  const modals = useUi((s) => s.modals);
  const modal = modals[modals.length - 1];
  if (!modal) return null;
  switch (modal.type) {
    case 'comments':
      return <CommentsSheet key={`comments-${modal.postId}`} postId={modal.postId} />;
    case 'share':
      return <ShareSheet key={`share-${modal.postId}`} postId={modal.postId} />;
    case 'options':
      return <PostOptionsSheet key={`options-${modal.postId}`} postId={modal.postId} />;
    case 'editCaption':
      return <EditCaptionSheet key={`caption-${modal.postId}`} postId={modal.postId} />;
    case 'storyViewer':
      return (
        <StoryViewer
          key={`story-${modal.userId}-${modal.highlightId ?? ''}-${modal.storyId ?? ''}-${modals.length}`}
          userId={modal.userId}
          highlightId={modal.highlightId}
          initialStoryId={modal.storyId}
        />
      );
    case 'createStory':
      return <CreateStorySheet key="create-story" />;
    case 'storyViewers':
      return <StoryViewersSheet key={`viewers-${modal.storyId}`} storyId={modal.storyId} />;
    case 'newHighlight':
      return <NewHighlightSheet key="new-highlight" />;
    case 'confirm':
      return (
        <ConfirmSheet
          key={`confirm-${modals.length}`}
          title={modal.title}
          message={modal.message}
          confirmLabel={modal.confirmLabel}
          danger={modal.danger}
          onConfirm={modal.onConfirm}
        />
      );
    case 'accounts':
      return <AccountSwitcherSheet key="accounts" />;
    case 'newMessage':
      return <NewMessageSheet key="new-message" />;
    case 'note':
      return <NoteSheet key="note" />;
    case 'location':
      return <LocationSheet key="location" current={modal.current} onPick={modal.onPick} />;
    case 'music':
      return <MusicSheet key="music" current={modal.current} onPick={modal.onPick} />;
    default:
      return null;
  }
}

export { copyText };
