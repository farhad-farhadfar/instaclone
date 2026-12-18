import { useMemo, useState } from 'react';
import type { ID, NotificationItem, NotificationKind, User } from '../lib/types';
import { dayGroup, timeAgo } from '../lib/format';
import { appStore, useApp } from '../store/useApp';
import { followRequestsFor, followStatus, notificationsFor, unreadNotificationCount } from '../store/selectors';
import { toast } from '../store/uiStore';
import { openPost, openUser, useNav } from '../nav/nav';
import { Avatar, EmptyState, ScreenHeader, SmartImage } from '../components/ui';
import { useScrollRestore } from '../components/useScroll';
import { cn } from '../lib/cn';
import { hapticLight } from '../lib/haptics';

type Filter = 'all' | 'likes' | 'comments' | 'follows';

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'likes', label: 'Likes' },
  { id: 'comments', label: 'Comments' },
  { id: 'follows', label: 'Follows' },
];

function matchesFilter(kind: NotificationKind, filter: Filter): boolean {
  if (filter === 'all') return true;
  if (filter === 'likes') return kind === 'like' || kind === 'story_like';
  if (filter === 'comments') return kind === 'comment' || kind === 'comment_like' || kind === 'mention' || kind === 'story_reply';
  return kind === 'follow' || kind === 'follow_request' || kind === 'follow_accepted';
}

interface Row {
  key: string;
  ids: ID[];
  kind: NotificationKind;
  actors: User[];
  postId?: ID;
  text?: string;
  createdAt: number;
  read: boolean;
}

function groupRows(items: NotificationItem[], users: Record<ID, User>): Row[] {
  const rows: Row[] = [];
  const likeIndex = new Map<string, Row>();
  for (const n of items) {
    const actor = users[n.actorId];
    if (!actor) continue;
    if (n.kind === 'like' && n.postId) {
      const key = `like:${n.postId}:${n.read ? 'r' : 'u'}`;
      const existing = likeIndex.get(key);
      if (existing) {
        if (!existing.actors.some((a) => a.id === actor.id)) existing.actors.push(actor);
        existing.ids.push(n.id);
        existing.createdAt = Math.min(existing.createdAt, n.createdAt);
        continue;
      }
      const row: Row = {
        key,
        ids: [n.id],
        kind: 'like',
        actors: [actor],
        postId: n.postId,
        createdAt: n.createdAt,
        read: n.read,
      };
      likeIndex.set(key, row);
      rows.push(row);
      continue;
    }
    rows.push({
      key: n.id,
      ids: [n.id],
      kind: n.kind,
      actors: [actor],
      postId: n.postId,
      text: n.text,
      createdAt: n.createdAt,
      read: n.read,
    });
  }
  return rows.sort((a, b) => b.createdAt - a.createdAt);
}

function rowText(row: Row, postKind: 'reel' | 'photo' | undefined): { bold: string; rest: string } {
  const first = row.actors[0];
  const others = row.actors.length - 1;
  switch (row.kind) {
    case 'like':
      return {
        bold: others > 0 ? `${first.username} and ${others} ${others === 1 ? 'other' : 'others'}` : first.username,
        rest: ` liked your ${postKind === 'reel' ? 'reel' : 'post'}.`,
      };
    case 'comment':
      return { bold: first.username, rest: ` commented: ${row.text ?? 'love this'}` };
    case 'comment_like':
      return { bold: first.username, rest: ' liked your comment.' };
    case 'follow':
      return { bold: first.username, rest: ' started following you.' };
    case 'follow_request':
      return { bold: first.username, rest: ' requested to follow you.' };
    case 'follow_accepted':
      return { bold: first.username, rest: ' accepted your follow request. You can now see their posts.' };
    case 'mention':
      return { bold: first.username, rest: ` mentioned you: ${row.text ?? '@you'}` };
    case 'story_like':
      return { bold: first.username, rest: ' liked your story.' };
    case 'story_reply':
      return { bold: first.username, rest: ` replied to your story: ${row.text ?? ''}` };
  }
}

function FollowBackSmall({ userId }: { userId: ID }) {
  const me = useApp((s) => s.currentUserId);
  const status = useApp((s) => (me ? followStatus(s, me, userId) : 'none'));
  const username = useApp((s) => s.users[userId]?.username ?? '');
  if (!me || me === userId || status !== 'none') return null;
  return (
    <button
      type="button"
      className="btn btn-primary btn-sm"
      onClick={() => {
        appStore.getState().toggleFollow(userId);
        hapticLight();
        toast(`Following @${username}`);
      }}
    >
      Follow
    </button>
  );
}

export function ActivityScreen() {
  const meId = useApp((s) => s.currentUserId);
  const usersMap = useApp((s) => s.users);
  const postsMap = useApp((s) => s.posts);
  const notifications = useApp((s) => s.notifications);
  const requestsMap = useApp((s) => s.followRequests);
  const unread = useApp((s) => unreadNotificationCount(s, s.currentUserId));
  const [filter, setFilter] = useState<Filter>('all');
  const { ref: scrollRef, onScroll } = useScrollRestore<HTMLDivElement>('activity');

  const all = useMemo(() => {
    void notifications;
    return notificationsFor(appStore.getState(), meId);
  }, [meId, notifications, usersMap]);

  const rows = useMemo(() => {
    return groupRows(
      all.filter((n) => matchesFilter(n.kind, filter)),
      usersMap,
    );
  }, [all, filter, usersMap]);

  const requests = useMemo(() => {
    void requestsMap;
    return followRequestsFor(appStore.getState(), meId);
  }, [meId, requestsMap, usersMap]);

  if (!meId) return null;

  const grouped: { label: 'Today' | 'This week' | 'Earlier'; rows: Row[] }[] = [];
  for (const row of rows) {
    const label = dayGroup(row.createdAt);
    const last = grouped[grouped.length - 1];
    if (last && last.label === label) last.rows.push(row);
    else grouped.push({ label, rows: [row] });
  }

  const openRow = (row: Row) => {
    for (const id of row.ids) appStore.getState().markNotificationRead(id);
    if (row.postId && postsMap[row.postId]) {
      openPost(row.postId);
      return;
    }
    openUser(row.actors[0].id);
  };

  const actor = (row: Row) => row.actors[0];

  return (
    <div className="screen">
      <ScreenHeader
        title="Activity"
        onBack={() => useNav.getState().pop()}
        right={
          unread > 0 ? (
            <button
              type="button"
              className="px-2 py-2 text-[13px] font-semibold text-accent"
              onClick={() => {
                appStore.getState().markAllNotificationsRead();
                toast('All caught up');
              }}
            >
              Mark all read
            </button>
          ) : null
        }
      />

      <div ref={scrollRef} className="scroll-area" onScroll={onScroll}>
        <div className="pb-nav">
          {requests.length > 0 ? (
            <section>
              <div className="section-label">Follow requests</div>
              {requests.map((id) => {
                const u = usersMap[id];
                if (!u) return null;
                return (
                  <div key={id} className="flex items-center gap-3 px-4 py-2">
                    <button
                      type="button"
                      className="shrink-0"
                      aria-label={`Open ${u.username}'s profile`}
                      onClick={() => openUser(u.id)}
                    >
                      <Avatar user={u} size={48} />
                    </button>
                    <button
                      type="button"
                      className="min-w-0 flex-1 text-left"
                      onClick={() => openUser(u.id)}
                    >
                      <div className="truncate text-[14px] font-semibold">{u.username}</div>
                      <div className="truncate text-[12.5px] text-ink2">Wants to follow you</div>
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                          appStore.getState().acceptFollowRequest(id);
                          hapticLight();
                          toast(`@${u.username} now follows you`);
                        }}
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          appStore.getState().declineFollowRequest(id);
                          toast('Request deleted');
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </section>
          ) : null}

          <div className="no-scrollbar flex gap-2 overflow-x-auto px-3.5 pt-3 pb-1">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={cn('chip', filter === f.id && 'active')}
                aria-pressed={filter === f.id}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>

          {rows.length === 0 ? (
            <EmptyState
              icon="heart"
              title="No activity yet"
              body="When people like, comment on or follow you, it shows up here."
            />
          ) : (
            grouped.map((group) => (
              <section key={group.label}>
                <div className="section-label">{group.label}</div>
                {group.rows.map((row) => {
                  const a = actor(row);
                  const post = row.postId ? postsMap[row.postId] : undefined;
                  const { bold, rest } = rowText(row, post?.kind);
                  return (
                    <div key={row.key} className={cn('list-row', !row.read && 'bg-[color-mix(in_srgb,var(--accent)_6%,transparent)]')}>
                      <button
                        type="button"
                        className="shrink-0"
                        aria-label={`Open ${a.username}'s profile`}
                        onClick={() => {
                          for (const id of row.ids) appStore.getState().markNotificationRead(id);
                          openUser(a.id);
                        }}
                      >
                        <Avatar user={a} size={44} />
                      </button>
                      <button type="button" className="list-row-text text-left" onClick={() => openRow(row)}>
                        <span className="leading-snug break-words">
                          <span className="font-semibold">{bold}</span>
                          <span className="text-ink">{rest}</span>
                        </span>
                        <span className="mt-0.5 block text-[12px] text-ink3">
                          {timeAgo(row.createdAt)}
                          {row.kind === 'follow_request' ? ' · tap to view profile' : ''}
                        </span>
                      </button>
                      {row.kind === 'follow' ? <FollowBackSmall userId={a.id} /> : null}
                      {post ? (
                        <button
                          type="button"
                          aria-label="Open post"
                          onClick={() => openRow(row)}
                          className="shrink-0"
                        >
                          <SmartImage src={post.media[0]} alt="" className="list-thumb" />
                        </button>
                      ) : null}
                      {!row.read ? <span className="badge-dot shrink-0" aria-label="Unread" /> : null}
                    </div>
                  );
                })}
              </section>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

