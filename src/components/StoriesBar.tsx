import { useMemo } from 'react';
import { appStore, useApp } from '../store/useApp';
import { canSeePosts } from '../store/selectors';
import { openModal } from '../store/uiStore';
import { openCreate } from '../store/uiStore';
import { Avatar } from './ui';
import { Icon } from './Icon';
import { cn } from '../lib/cn';
import { STORY_TTL_MS } from '../lib/types';

export function StoriesBar() {
  const viewerId = useApp((s) => s.currentUserId);
  const storyOrder = useApp((s) => s.storyOrder);
  const storiesMap = useApp((s) => s.stories);
  const usersMap = useApp((s) => s.users);
  const followsMap = useApp((s) => s.follows);
  const followRequests = useApp((s) => s.followRequests);

  const items = useMemo(() => {
    const now = Date.now();
    const byUser = new Map<string, { stories: typeof storiesMap[string][]; unseen: boolean }>();
    for (const id of storyOrder) {
      const s = storiesMap[id];
      if (!s || now - s.createdAt >= STORY_TTL_MS) continue;
      if (s.userId !== viewerId) {
        const author = usersMap[s.userId];
        if (!author) continue;
        if (author.isPrivate && !(followsMap[viewerId ?? ''] ?? []).includes(author.id)) continue;
      }
      const entry = byUser.get(s.userId) ?? { stories: [], unseen: false };
      entry.stories.push(s);
      if (viewerId && !s.viewers.includes(viewerId) && s.userId !== viewerId) entry.unseen = true;
      byUser.set(s.userId, entry);
    }
    const out = [...byUser.entries()].map(([userId, entry]) => {
      const stories = entry.stories.sort((a, b) => a.createdAt - b.createdAt);
      const isSelf = userId === viewerId;
      const unseen = isSelf ? true : stories.some((s) => !viewerId || !s.viewers.includes(viewerId));
      const latest = stories[stories.length - 1]?.createdAt ?? 0;
      return { userId, stories, unseen, isSelf, latest };
    });
    out.sort((a, b) => {
      if (a.isSelf !== b.isSelf) return a.isSelf ? -1 : 1;
      if (a.unseen !== b.unseen) return a.unseen ? -1 : 1;
      return b.latest - a.latest;
    });
    return out;
  }, [storyOrder, storiesMap, usersMap, followsMap, viewerId, followRequests]);

  if (!viewerId) return null;
  const me = usersMap[viewerId];
  if (!me) return null;
  const selfItem = items.find((i) => i.isSelf);
  const others = items.filter((i) => !i.isSelf);

  return (
    <div className="stories-bar" aria-label="Stories" role="list">
      <button
        type="button"
        role="listitem"
        className="story-item"
        aria-label={selfItem ? 'Open your story' : 'Add to your story'}
        onClick={() => {
          if (selfItem) openModal({ type: 'storyViewer', userId: viewerId });
          else openCreate('story');
        }}
      >
        <span className={cn('story-ring', !selfItem && 'seen')}>
          <span className="inner">
            <Avatar user={me} size={62} />
          </span>
        </span>
        <span className="story-add" aria-hidden="true">
          <Icon name="plus" size={12} strokeWidth={2.6} />
        </span>
        <span className="story-name">Your story</span>
      </button>

      {others.map((item) => {
        const u = usersMap[item.userId];
        if (!u) return null;
        return (
          <button
            key={item.userId}
            type="button"
            role="listitem"
            className="story-item"
            aria-label={`${u.username}'s story, ${item.unseen ? 'new' : 'seen'}`}
            onClick={() => {
              if (!canSeePosts(appStore.getState(), viewerId, u.id)) return;
              openModal({ type: 'storyViewer', userId: u.id });
            }}
          >
            <span className={cn('story-ring', !item.unseen && 'seen')}>
              <span className="inner">
                <Avatar user={u} size={62} />
              </span>
            </span>
            <span className="story-name">{u.username}</span>
          </button>
        );
      })}
    </div>
  );
}
