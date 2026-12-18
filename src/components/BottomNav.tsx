import { useCallback } from 'react';
import { useApp } from '../store/useApp';
import { useNav, type Tab } from '../nav/nav';
import { openCreate } from '../store/uiStore';
import { hapticLight } from '../lib/haptics';
import { Avatar } from './ui';
import { Icon } from './Icon';
import { cn } from '../lib/cn';

export function BottomNav({ visible }: { visible: boolean }) {
  const tab = useNav((s) => s.tab);
  const switchTab = useNav((s) => s.switchTab);
  const me = useApp((s) => (s.currentUserId ? s.users[s.currentUserId] : undefined));

  const go = useCallback(
    (next: Tab) => {
      hapticLight();
      switchTab(next);
    },
    [switchTab],
  );

  return (
    <nav className={cn('tabbar', !visible && 'hidden')} aria-label="Primary" aria-hidden={!visible}>
      <button
        type="button"
        className={cn('tab-item', tab === 'home' && 'active')}
        aria-label="Home"
        aria-current={tab === 'home' ? 'page' : undefined}
        onClick={() => go('home')}
      >
        <Icon name={tab === 'home' ? 'homeFill' : 'home'} size={26} />
      </button>
      <button
        type="button"
        className={cn('tab-item', tab === 'explore' && 'active')}
        aria-label="Explore"
        aria-current={tab === 'explore' ? 'page' : undefined}
        onClick={() => go('explore')}
      >
        <Icon name={tab === 'explore' ? 'exploreFill' : 'explore'} size={26} />
      </button>
      <button
        type="button"
        className="tab-item create-tab"
        aria-label="Create"
        onClick={() => {
          hapticLight();
          openCreate('post');
        }}
      >
        <Icon name="plusSquare" size={26} />
      </button>
      <button
        type="button"
        className={cn('tab-item', tab === 'reels' && 'active')}
        aria-label="Reels"
        aria-current={tab === 'reels' ? 'page' : undefined}
        onClick={() => go('reels')}
      >
        <Icon name="reels" size={26} />
      </button>
      <button
        type="button"
        className={cn('tab-item', tab === 'profile' && 'active')}
        aria-label="Profile"
        aria-current={tab === 'profile' ? 'page' : undefined}
        onClick={() => go('profile')}
      >
        {me ? (
          <span
            className="inline-grid rounded-full"
            style={{ boxShadow: tab === 'profile' ? '0 0 0 1.8px var(--text)' : '0 0 0 1.5px transparent', padding: 1 }}
          >
            <Avatar user={me} size={25} />
          </span>
        ) : (
          <Icon name="users" size={26} />
        )}
      </button>
    </nav>
  );
}
