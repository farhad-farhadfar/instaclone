import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { ID, Message } from '../lib/types';
import { hapticLight } from '../lib/haptics';
import { pickImages, storeImageBlob } from '../lib/media';
import { replyFor } from '../lib/sim';
import { appStore, useApp } from '../store/useApp';
import { openModal, toast } from '../store/uiStore';
import { openPost, openUser, useNav } from '../nav/nav';
import { Avatar, SmartImage, VerifiedBadge } from '../components/ui';
import { Icon } from '../components/Icon';
import { cn } from '../lib/cn';

function MessageBubble({
  message,
  isOwn,
  seen,
}: {
  message: Message;
  isOwn: boolean;
  seen: boolean;
}) {
  const post = useApp((s) => (message.postId ? s.posts[message.postId] : undefined));
  const postAuthor = useApp((s) => (post ? s.users[post.userId] : undefined));
  const tapRef = useRef<{ t: number; x: number; y: number }>({ t: 0, x: 0, y: 0 });
  const downRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  const react = () => {
    appStore.getState().reactToMessage(message.id, '❤️');
    hapticLight();
  };

  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    downRef.current = { x: e.clientX, y: e.clientY, moved: false };
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = downRef.current;
    if (!d) return;
    if (Math.abs(e.clientX - d.x) > 8 || Math.abs(e.clientY - d.y) > 8) d.moved = true;
  };
  const onUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = downRef.current;
    downRef.current = null;
    if (d?.moved) return;
    const now = Date.now();
    const last = tapRef.current;
    if (now - last.t < 320 && Math.abs(e.clientX - last.x) < 30 && Math.abs(e.clientY - last.y) < 30) {
      tapRef.current = { t: 0, x: 0, y: 0 };
      react();
    } else {
      tapRef.current = { t: now, x: e.clientX, y: e.clientY };
    }
  };

  const bubbleClass = cn('chat-bubble', isOwn ? 'me' : 'them');

  if (message.kind === 'post' || message.kind === 'reel') {
    return (
      <div className={cn('flex flex-col', isOwn ? 'items-end' : 'items-start')}>
        <div
          className={bubbleClass}
          style={{ padding: 6, maxWidth: '82%' }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
        >
          {post ? (
            <button
              type="button"
              className="flex w-[220px] max-w-full items-center gap-3 rounded-[16px] p-2 text-left"
              style={{
                background: isOwn ? 'rgba(255,255,255,0.14)' : 'var(--surface)',
                color: isOwn ? '#fff' : 'var(--text)',
              }}
              onClick={() => openPost(post.id)}
            >
              <SmartImage
                src={post.media[0]}
                alt={post.caption || 'Shared post'}
                className="h-[64px] w-[56px] shrink-0 rounded-[10px] object-cover"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold">
                  {postAuthor?.username ?? 'Post'}
                </span>
                <span className="block truncate text-[12px] opacity-75">
                  {message.kind === 'reel' ? 'Reel' : 'Post'}
                  {post.caption ? ` · ${post.caption}` : ''}
                </span>
                <span className="mt-1 block text-[12px] font-semibold" style={{ color: isOwn ? '#fff' : 'var(--accent)' }}>
                  View {message.kind === 'reel' ? 'reel' : 'post'}
                </span>
              </span>
            </button>
          ) : (
            <span className="block px-2 py-1 text-[13.5px] opacity-80">This post is no longer available.</span>
          )}
          {message.reaction ? <span className="reaction-chip">{message.reaction}</span> : null}
        </div>
      </div>
    );
  }

  if (message.kind === 'image') {
    return (
      <div className={cn('flex flex-col', isOwn ? 'items-end' : 'items-start')}>
        <div
          className={bubbleClass}
          style={{ padding: 4 }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
        >
          <SmartImage
            src={message.media}
            alt="Shared photo"
            className="block max-h-[320px] w-[220px] max-w-full rounded-[16px] object-cover"
          />
          {message.reaction ? <span className="reaction-chip">{message.reaction}</span> : null}
        </div>
        {isOwn && seen ? (
          <span className="mt-1 px-1 text-[11px] text-ink3">Seen</span>
        ) : null}
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col', isOwn ? 'items-end' : 'items-start')}>
      <div
        className={bubbleClass}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
      >
        {message.kind === 'story_reply' ? (
          <span className="mb-1 flex items-center gap-1 text-[11.5px] opacity-75">
            <Icon name="note" size={13} />
            Replied to story
          </span>
        ) : null}
        <span className="whitespace-pre-wrap">{message.text}</span>
        {message.reaction ? <span className="reaction-chip">{message.reaction}</span> : null}
      </div>
      {isOwn && seen ? <span className="mt-1 px-1 text-[11px] text-ink3">Seen</span> : null}
    </div>
  );
}

export function ChatScreen({ chatId }: { chatId: ID }) {
  const chat = useApp((s) => s.chats[chatId]);
  const meId = useApp((s) => s.currentUserId);
  const usersMap = useApp((s) => s.users);
  const messagesMap = useApp((s) => s.messages);
  const msgIds = useApp((s) => s.messagesByChat[chatId]);
  const [draft, setDraft] = useState('');
  const [typing, setTyping] = useState(false);
  const [busyImage, setBusyImage] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const messages = useMemo(
    () =>
      (msgIds ?? [])
        .map((id) => messagesMap[id])
        .filter((m): m is Message => Boolean(m))
        .sort((a, b) => a.createdAt - b.createdAt),
    [msgIds, messagesMap],
  );

  const otherId = chat && meId ? chat.participantIds.find((id) => id !== meId) : undefined;
  const other = otherId ? usersMap[otherId] : undefined;

  useEffect(() => {
    const list = timers.current;
    return () => {
      for (const t of list) clearTimeout(t);
    };
  }, []);

  useEffect(() => {
    appStore.getState().markChatRead(chatId);
  }, [chatId, messages.length]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length, typing]);

  const grow = useCallback(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(112, el.scrollHeight)}px`;
  }, []);

  if (!chat || !meId || !other) {
    return (
      <div className="screen">
        <header className="topbar compact">
          <button type="button" className="icon-btn -ml-2" aria-label="Go back" onClick={() => useNav.getState().pop()}>
            <Icon name="chevronLeft" size={26} />
          </button>
          <div className="topbar-title">Chat</div>
          <span />
        </header>
        <div className="scroll-area">
          <div className="empty-state">
            <div className="empty-state-title">This chat is no longer available</div>
          </div>
        </div>
      </div>
    );
  }

  const scheduleReply = (text: string) => {
    if (!other.isDemo) return;
    if (!appStore.getState().settings.notifyMessages) return;
    for (const t of timers.current) clearTimeout(t);
    timers.current = [];
    const t1 = setTimeout(() => {
      setTyping(true);
    }, 480);
    const delay = 1800 + Math.random() * 900;
    const t2 = setTimeout(() => {
      const reply = replyFor(text);
      appStore.getState().simulateMessage(chatId, other.id, reply);
      setTyping(false);
    }, delay);
    timers.current = [t1, t2];
  };

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    const id = appStore.getState().sendMessage(chatId, { kind: 'text', text });
    if (!id) return;
    setDraft('');
    if (inputRef.current) inputRef.current.style.height = 'auto';
    hapticLight();
    scheduleReply(text);
  };

  const sendImage = async () => {
    if (busyImage) return;
    setBusyImage(true);
    try {
      const blobs = await pickImages(1);
      if (blobs[0]) {
        const ref = await storeImageBlob(blobs[0]);
        appStore.getState().sendMessage(chatId, { kind: 'image', media: ref });
        hapticLight();
        scheduleReply('sent a photo');
      }
    } catch {
      toast("Couldn't attach that photo");
    } finally {
      setBusyImage(false);
    }
  };

  const lastOwnId = [...messages].reverse().find((m) => m.senderId === meId)?.id;
  const otherReadAt = chat.lastReadAt[other.id] ?? 0;

  return (
    <div className="screen">
      <header className="topbar compact">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <button
            type="button"
            className="icon-btn -ml-2"
            aria-label="Go back"
            onClick={() => useNav.getState().pop()}
          >
            <Icon name="chevronLeft" size={26} />
          </button>
          <button
            type="button"
            className="flex min-w-0 items-center gap-2 text-left"
            aria-label={`Open ${other.username}'s profile`}
            onClick={() => openUser(other.id)}
          >
            <Avatar user={other} size={32} online />
            <span className="min-w-0">
              <span className="flex items-center gap-1 text-[15px] font-semibold">
                <span className="truncate">{other.username}</span>
                {other.isVerified ? <VerifiedBadge size={13} /> : null}
              </span>
              <span className="block text-[11.5px] text-ink2">
                {typing ? 'typing…' : 'Active now'}
              </span>
            </span>
          </button>
        </div>
        <button
          type="button"
          className="icon-btn"
          aria-label="Chat options"
          onClick={() =>
            openModal({
              type: 'confirm',
              title: `View @${other.username}'s profile?`,
              confirmLabel: 'View profile',
              onConfirm: () => openUser(other.id),
            })
          }
        >
          <Icon name="info" size={23} />
        </button>
      </header>

      <div className="scroll-area" style={{ padding: '12px 14px 8px' }}>
        <div className="flex flex-col gap-2.5">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <Avatar user={other} size={86} />
              <div className="text-[18px] font-bold">{other.name}</div>
              <div className="text-[13.5px] text-ink2">
                You're both on this device. Say hi to start the conversation.
              </div>
              <div className="mt-2 flex gap-2">
                {['👋', '❤️', '🔥'].map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: 0, width: 56, fontSize: 22 }}
                    aria-label={`Send ${emoji}`}
                    onClick={() => {
                      appStore.getState().sendMessage(chatId, { kind: 'text', text: emoji });
                      hapticLight();
                    }}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => (
              <MessageBubble
                key={m.id}
                message={m}
                isOwn={m.senderId === meId}
                seen={m.id === lastOwnId && otherReadAt >= m.createdAt}
              />
            ))
          )}

          {typing ? (
            <div className="chat-bubble them" style={{ padding: '10px 14px', width: 'fit-content' }} aria-label={`${other.username} is typing`}>
              <span className="typing-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            </div>
          ) : null}
          <div ref={endRef} />
        </div>
      </div>

      <div className="chat-bar">
        <button
          type="button"
          className="icon-btn"
          aria-label="Send a photo"
          onClick={sendImage}
          disabled={busyImage}
        >
          {busyImage ? <span className="spinner" /> : <Icon name="camera" size={24} />}
        </button>
        <textarea
          ref={inputRef}
          className="chat-input"
          rows={1}
          placeholder="Message…"
          aria-label="Message"
          value={draft}
          maxLength={1000}
          onChange={(e) => {
            setDraft(e.target.value);
            grow();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
        />
        {draft.trim() ? (
          <button type="button" className="btn-link px-2 py-2" aria-label="Send message" onClick={send}>
            <Icon name="send" size={24} />
          </button>
        ) : (
          <button
            type="button"
            className="icon-btn"
            aria-label="Send a heart"
            onClick={() => {
              appStore.getState().sendMessage(chatId, { kind: 'text', text: '❤️' });
              hapticLight();
            }}
          >
            <Icon name="heart" size={24} />
          </button>
        )}
      </div>
    </div>
  );
}

