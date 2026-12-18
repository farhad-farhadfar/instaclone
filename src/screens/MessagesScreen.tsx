import { useMemo } from 'react';
import type { Message } from '../lib/types';
import { appStore, useApp } from '../store/useApp';
import { notesFor, ownNote } from '../store/selectors';
import { openModal } from '../store/uiStore';
import { useNav } from '../nav/nav';
import { Avatar, EmptyState } from '../components/ui';
import { Icon } from '../components/Icon';
import { useScrollRestore } from '../components/useScroll';
import { cn } from '../lib/cn';
import { timeAgo } from '../lib/format';

export function MessagesScreen() {
  const meId = useApp((s) => s.currentUserId);
  const me = useApp((s) => (s.currentUserId ? s.users[s.currentUserId] : undefined));
  const usersMap = useApp((s) => s.users);
  const chatsMap = useApp((s) => s.chats);
  const chatOrder = useApp((s) => s.chatOrder);
  const messagesMap = useApp((s) => s.messages);
  const messagesByChat = useApp((s) => s.messagesByChat);
  const notesMap = useApp((s) => s.notes);
  const followsMap = useApp((s) => s.follows);
  const { ref: scrollRef, onScroll } = useScrollRestore<HTMLDivElement>('messages');

  const summaries = useMemo(() => {
    void chatsMap;
    void chatOrder;
    void messagesMap;
    void messagesByChat;
    void usersMap;
    if (!meId) return [];
    const state = appStore.getState();
    const out: {
      chatId: string;
      otherId: string;
      lastText: string;
      lastAt: number;
      unread: number;
      lastFromMe: boolean;
    }[] = [];
    for (const chat of Object.values(state.chats)) {
      if (!chat.participantIds.includes(meId)) continue;
      const otherId = chat.participantIds.find((id) => id !== meId);
      if (!otherId || !state.users[otherId]) continue;
      const ids = state.messagesByChat[chat.id] ?? [];
      let last: Message | null = null;
      let unread = 0;
      const readAt = chat.lastReadAt[meId] ?? 0;
      for (const id of ids) {
        const m: Message | undefined = state.messages[id];
        if (!m) continue;
        if (!last || m.createdAt >= last.createdAt) last = m;
        if (m.senderId !== meId && m.createdAt > readAt) unread += 1;
      }
      let lastText = 'Say hi 👋';
      if (last) {
        if (last.kind === 'text' || last.kind === 'story_reply') lastText = last.text ?? '';
        else if (last.kind === 'image') lastText = '📷 Photo';
        else if (last.kind === 'post') lastText = '📸 Shared a post';
        else if (last.kind === 'reel') lastText = '🎬 Shared a reel';
        if (last.kind === 'text' && last.reaction) lastText = `${last.reaction} ${lastText}`;
      }
      out.push({
        chatId: chat.id,
        otherId,
        lastText,
        lastAt: last?.createdAt ?? chat.lastMessageAt,
        unread,
        lastFromMe: last?.senderId === meId,
      });
    }
    out.sort((a, b) => b.lastAt - a.lastAt);
    return out;
  }, [meId, chatsMap, chatOrder, messagesMap, messagesByChat, usersMap]);

  const myNote = useMemo(() => {
    void notesMap;
    return ownNote(appStore.getState(), meId, Date.now());
  }, [meId, notesMap]);

  const friendNotes = useMemo(() => {
    return notesFor(appStore.getState(), meId, Date.now()).filter((n) => usersMap[n.userId]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meId, notesMap, usersMap, followsMap]);

  if (!meId || !me) return null;

  const openChatWith = (userId: string) => {
    const chatId = appStore.getState().getOrCreateChat(userId);
    if (chatId) useNav.getState().push({ name: 'chat', chatId });
  };

  return (
    <div className="screen">
      <header className="topbar compact">
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="icon-btn -ml-1"
            aria-label="Go back"
            onClick={() => useNav.getState().pop()}
          >
            <Icon name="chevronLeft" size={26} />
          </button>
          <button
            type="button"
            className="flex min-w-0 items-center gap-1"
            aria-label="Switch account"
            onClick={() => openModal({ type: 'accounts' })}
          >
            <span className="max-w-[140px] truncate text-[16px] font-bold tracking-[-0.01em]">
              {me.username}
            </span>
            <Icon name="chevronDown" size={15} />
          </button>
        </div>
        <span className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[16px] font-bold">
          Messages
        </span>
        <button
          type="button"
          className="icon-btn"
          aria-label="New message"
          onClick={() => openModal({ type: 'newMessage' })}
        >
          <Icon name="edit" size={24} />
        </button>
      </header>

      <div ref={scrollRef} className="scroll-area" onScroll={onScroll}>
        <div className="pb-nav">
          <div className="no-scrollbar flex gap-4 overflow-x-auto px-4 py-3" aria-label="Notes">
            <button
              type="button"
              className="flex w-[72px] shrink-0 flex-col items-center gap-1.5"
              aria-label={myNote ? `Edit your note: ${myNote.text}` : 'Add a note'}
              onClick={() => openModal({ type: 'note' })}
            >
              <span className={cn('note-pill w-full text-center', !myNote && 'empty')}>
                {myNote ? myNote.text : '+ Note'}
              </span>
              <span className="relative">
                <Avatar user={me} size={56} />
              </span>
              <span className="w-full truncate text-center text-[11.5px] font-medium">Your note</span>
            </button>

            {friendNotes.map((n) => {
              const u = usersMap[n.userId];
              if (!u) return null;
              return (
                <button
                  key={n.userId}
                  type="button"
                  className="flex w-[72px] shrink-0 flex-col items-center gap-1.5"
                  aria-label={`${u.username}'s note: ${n.text}. Open chat.`}
                  onClick={() => openChatWith(u.id)}
                >
                  <span className="note-pill w-full text-center">{n.text}</span>
                  <span className="relative inline-grid">
                    <Avatar user={u} size={56} />
                    <span
                      className="absolute right-0 bottom-0 h-3.5 w-3.5 rounded-full border-2"
                      style={{ background: 'var(--ok)', borderColor: 'var(--bg)' }}
                    />
                  </span>
                  <span className="w-full truncate text-center text-[11.5px] text-ink">{u.username}</span>
                </button>
              );
            })}
          </div>

          {summaries.length === 0 ? (
            <EmptyState
              icon="message"
              title="No messages yet"
              body="Say hi to someone — it's just between the two of you on this device."
              action={
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => openModal({ type: 'newMessage' })}
                >
                  New message
                </button>
              }
            />
          ) : (
            <div>
              {summaries.map((s) => {
                const u = usersMap[s.otherId];
                if (!u) return null;
                const unread = s.unread > 0;
                return (
                  <button
                    key={s.chatId}
                    type="button"
                    className="list-row"
                    onClick={() => useNav.getState().push({ name: 'chat', chatId: s.chatId })}
                  >
                    <span className="relative inline-grid shrink-0">
                      <Avatar user={u} size={56} />
                      <span
                        className="absolute right-0.5 bottom-0.5 h-3.5 w-3.5 rounded-full border-2"
                        style={{ background: 'var(--ok)', borderColor: 'var(--bg)' }}
                      />
                    </span>
                    <span className="list-row-text">
                      <span className="flex items-center gap-1">
                        <span className={cn('truncate', unread ? 'font-bold' : 'font-semibold')}>
                          {u.username}
                        </span>
                        {u.isVerified ? <Icon name="verified" size={13} className="shrink-0" style={{ color: 'var(--accent)' }} /> : null}
                        <span className="ml-1 shrink-0 text-[12px] font-normal text-ink3">
                          {timeAgo(s.lastAt)}
                        </span>
                      </span>
                      <span
                        className={cn(
                          'block truncate text-[13px]',
                          unread ? 'font-semibold text-ink' : 'text-ink2',
                        )}
                      >
                        {s.lastFromMe ? <span className="text-ink3">You: </span> : null}
                        {s.lastText}
                      </span>
                    </span>
                    {unread ? (
                      <span
                        className="grid h-[18px] min-w-[18px] shrink-0 place-items-center rounded-full px-1 text-[10px] font-bold text-white"
                        style={{ background: 'var(--accent)' }}
                        aria-label={`${s.unread} unread`}
                      >
                        {s.unread}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
