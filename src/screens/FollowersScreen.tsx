import { useMemo, useState } from 'react';
import type { ID } from '../lib/types';
import { formatCount } from '../lib/format';
import { useApp } from '../store/useApp';
import { openUser, useNav } from '../nav/nav';
import { Avatar, EmptyState, FollowButton, ScreenHeader, VerifiedBadge } from '../components/ui';
import { useScrollRestore } from '../components/useScroll';
import { cn } from '../lib/cn';

export function FollowersScreen({ userId, initialTab }: { userId: ID; initialTab: 'followers' | 'following' }) {
  const usersMap = useApp((s) => s.users);
  const followsMap = useApp((s) => s.follows);
  const user = usersMap[userId];
  const [tab, setTab] = useState<'followers' | 'following'>(initialTab);
  const { ref: scrollRef, onScroll } = useScrollRestore<HTMLDivElement>(`followers:${userId}:${initialTab}`);

  const lists = useMemo(() => {
    const followers: ID[] = [];
    const following: ID[] = [];
    for (const [followerId, targets] of Object.entries(followsMap)) {
      if (usersMap[followerId] && targets.includes(userId)) followers.push(followerId);
    }
    for (const id of followsMap[userId] ?? []) {
      if (usersMap[id]) following.push(id);
    }
    followers.sort((a, b) => (usersMap[b]?.followerBoost ?? 0) - (usersMap[a]?.followerBoost ?? 0));
    following.sort((a, b) => (usersMap[b]?.followerBoost ?? 0) - (usersMap[a]?.followerBoost ?? 0));
    return { followers, following };
  }, [userId, followsMap, usersMap]);

  const ids = tab === 'followers' ? lists.followers : lists.following;

  if (!user) {
    return (
      <div className="screen">
        <ScreenHeader title="People" onBack={() => useNav.getState().pop()} />
        <EmptyState icon="users" title="This account isn't here" />
      </div>
    );
  }

  return (
    <div className="screen">
      <ScreenHeader title={user.username} onBack={() => useNav.getState().pop()} />
      <div className="px-4 pt-3 pb-1">
        <div className="pill-tabs w-full">
          <button
            type="button"
            className={cn('pill-tab flex-1 justify-center', tab === 'followers' && 'active')}
            aria-pressed={tab === 'followers'}
            onClick={() => setTab('followers')}
          >
            {formatCount(lists.followers.length)} followers
          </button>
          <button
            type="button"
            className={cn('pill-tab flex-1 justify-center', tab === 'following' && 'active')}
            aria-pressed={tab === 'following'}
            onClick={() => setTab('following')}
          >
            {formatCount(lists.following.length)} following
          </button>
        </div>
      </div>
      <div ref={scrollRef} className="scroll-area" onScroll={onScroll}>
        <div className="pb-10 pt-2">
          {ids.length === 0 ? (
            <EmptyState
              icon="users"
              title={tab === 'followers' ? 'No followers yet' : 'Not following anyone yet'}
              body={
                tab === 'followers'
                  ? 'When people follow this account, they show up here.'
                  : 'Accounts this profile follows show up here.'
              }
            />
          ) : (
            ids.map((id) => {
              const u = usersMap[id];
              if (!u) return null;
              return (
                <div key={id} className="list-row">
                  <button
                    type="button"
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    onClick={() => openUser(u.id)}
                  >
                    <Avatar user={u} size={46} />
                    <span className="min-w-0 flex-1">
                      <span className="list-row-title flex items-center gap-1">
                        <span className="truncate">{u.username}</span>
                        {u.isVerified ? <VerifiedBadge size={13} /> : null}
                      </span>
                      <span className="list-row-sub">{u.name}</span>
                    </span>
                  </button>
                  <FollowButton userId={u.id} size="sm" />
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

