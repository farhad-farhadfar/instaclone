import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { formatCount, timeAgo } from '../lib/format';
import { hapticLight } from '../lib/haptics';
import { mediaSrc } from '../lib/media';
import type { ID, User } from '../lib/types';
import { scheduleFollowAccepted, scheduleFollowBack } from '../lib/sim';
import { appStore, useApp } from '../store/useApp';
import { followStatus } from '../store/selectors';
import { toast, useUi } from '../store/uiStore';
import { Icon, type IconName } from './Icon';

const AVATAR_GRADIENTS: [string, string][] = [
  ['#ff9a3d', '#ff3d6e'],
  ['#22d3ee', '#4f46e5'],
  ['#34d399', '#0f766e'],
  ['#f472b6', '#7c3aed'],
  ['#fbbf24', '#ea580c'],
  ['#60a5fa', '#1d4ed8'],
  ['#a78bfa', '#db2777'],
  ['#f87171', '#991b1b'],
];

function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function avatarGradient(seed: string): string {
  const [a, b] = AVATAR_GRADIENTS[hashString(seed) % AVATAR_GRADIENTS.length];
  return `linear-gradient(135deg, ${a}, ${b})`;
}

export function avatarGradientAt(index: number): string {
  const [a, b] = AVATAR_GRADIENTS[Math.abs(index) % AVATAR_GRADIENTS.length];
  return `linear-gradient(135deg, ${a}, ${b})`;
}

export const AVATAR_PRESET_COUNT = AVATAR_GRADIENTS.length;

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function SmartImage({
  src,
  alt,
  className,
  style,
  eager = false,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  style?: CSSProperties;
  eager?: boolean;
}) {
  const url = mediaSrc(src);
  if (!url) {
    return (
      <span
        role="img"
        aria-label={alt}
        className={className}
        style={{ display: 'block', background: 'var(--surface-2)', ...style }}
      />
    );
  }
  return (
    <img
      src={url}
      alt={alt}
      className={className}
      style={style}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
    />
  );
}

export function Avatar({
  user,
  size = 32,
  ring = false,
  seen = false,
  online = false,
  className,
}: {
  user?: Pick<User, 'id' | 'name' | 'avatar'> | null;
  size?: number;
  ring?: boolean;
  seen?: boolean;
  online?: boolean;
  className?: string;
}) {
  if (!user) return null;
  const preset = /^grad:(\d+)$/.exec(user.avatar);
  const url = preset ? '' : mediaSrc(user.avatar);
  const fontSize = Math.max(10, Math.round(size * 0.38));
  const background = preset ? avatarGradientAt(Number(preset[1])) : avatarGradient(user.id + user.name);
  const inner = (
    <span
      className={cn('avatar', online && 'online', className)}
      style={{ width: size, height: size, fontSize, background: url ? undefined : background }}
    >
      {url ? <SmartImage src={user.avatar} alt="" /> : initialsOf(user.name)}
    </span>
  );
  if (!ring) return inner;
  return (
    <span className={cn('story-ring', seen && 'seen')}>
      <span className="inner">{inner}</span>
    </span>
  );
}

export function VerifiedBadge({ size = 14 }: { size?: number }) {
  return (
    <span className="verified" title="Verified">
      <Icon name="verified" size={size} />
    </span>
  );
}

export function Spinner({ large = false, className }: { large?: boolean; className?: string }) {
  return <span className={cn('spinner', large && 'spinner-lg', className)} role="status" aria-label="Loading" />;
}

export function Skeleton({ className, style }: { className?: string; style?: CSSProperties }) {
  return <span className={cn('skeleton', className)} style={style} aria-hidden="true" />;
}

export function EmptyState({
  icon = 'sparkle',
  title,
  body,
  action,
}: {
  icon?: IconName;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <span className="empty-state-icon">
        <Icon name={icon} size={30} />
      </span>
      <div className="empty-state-title">{title}</div>
      {body ? <div className="empty-state-body">{body}</div> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}

export function ScreenHeader({
  title,
  onBack,
  right,
  subtitle,
}: {
  title: ReactNode;
  onBack?: () => void;
  right?: ReactNode;
  subtitle?: ReactNode;
}) {
  return (
    <header className="topbar compact">
      <div className="flex min-w-0 items-center gap-1">
        {onBack ? (
          <button type="button" className="icon-btn -ml-2" aria-label="Go back" onClick={onBack}>
            <Icon name="chevronLeft" size={26} />
          </button>
        ) : null}
        <div className="topbar-title min-w-0">
          <span className="truncate">{title}</span>
          {subtitle}
        </div>
      </div>
      <div className="flex items-center gap-1">{right}</div>
    </header>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn('switch', checked && 'on')}
    >
      <span className="switch-knob" />
    </button>
  );
}

export function FollowButton({
  userId,
  size = 'sm',
  block = false,
  className,
}: {
  userId: ID;
  size?: 'sm' | 'md';
  block?: boolean;
  className?: string;
}) {
  const me = useApp((s) => s.currentUserId);
  const status = useApp((s) => (me ? followStatus(s, me, userId) : 'none'));
  const username = useApp((s) => s.users[userId]?.username ?? '');
  if (!me || me === userId || !username) return null;
  if (status === 'requested') {
    return (
      <button
        type="button"
        className={cn('btn btn-secondary', size === 'sm' && 'btn-sm', block && 'btn-block', className)}
        disabled
      >
        Requested
      </button>
    );
  }
  const following = status === 'following';
  const onClick = () => {
    const res = appStore.getState().toggleFollow(userId);
    hapticLight();
    if (res.status === 'following') {
      toast(`Following @${username}`);
      scheduleFollowBack(appStore, userId);
    } else if (res.status === 'requested') {
      toast(`Follow request sent to @${username}`);
      scheduleFollowAccepted(appStore, userId);
    } else {
      toast(`Unfollowed @${username}`);
    }
  };
  return (
    <button
      type="button"
      aria-pressed={following}
      onClick={onClick}
      className={cn(
        'btn',
        following ? 'btn-secondary' : 'btn-primary',
        size === 'sm' && 'btn-sm',
        block && 'btn-block',
        className,
      )}
    >
      {following ? 'Following' : 'Follow'}
    </button>
  );
}

export function Sheet({
  title,
  onClose,
  children,
  footer,
  headerRight,
}: {
  title?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  headerRight?: ReactNode;
}) {
  const [drag, setDrag] = useState(0);
  const dragRef = useRef<{ id: number; startY: number; startTime: number } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    dragRef.current = { id: e.pointerId, startY: e.clientY, startTime: Date.now() };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    setDrag(Math.max(0, e.clientY - d.startY));
  };
  const onUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    dragRef.current = null;
    const dy = Math.max(0, e.clientY - d.startY);
    const velocity = dy / Math.max(1, Date.now() - d.startTime);
    if (dy > 96 || (dy > 28 && velocity > 0.55)) {
      onClose();
    } else {
      setDrag(0);
    }
  };

  return (
    <div
      className="absolute inset-0 z-50 flex flex-col justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={typeof title === 'string' ? title : 'Sheet'}
    >
      <div className="sheet-backdrop" onClick={onClose} />
      <div
        className="sheet"
        style={{
          transform: drag ? `translateY(${drag}px)` : undefined,
          transition: drag ? 'none' : 'transform 0.2s var(--ease-out)',
        }}
      >
        <div
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          style={{ touchAction: 'none', flexShrink: 0, cursor: 'grab' }}
        >
          <div className="sheet-handle" />
          {title ? (
            <div className="sheet-head">
              <div className="sheet-title">{title}</div>
              <div className="flex items-center gap-1">
                {headerRight}
                <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
                  <Icon name="close" size={22} />
                </button>
              </div>
            </div>
          ) : null}
        </div>
        <div className="sheet-body">{children}</div>
        {footer}
      </div>
    </div>
  );
}

export function ToastHost() {
  const t = useUi((s) => s.toast);
  const dismiss = useUi((s) => s.dismissToast);
  if (!t) return null;
  return (
    <div key={t.id} className="toast" role="status" aria-live="polite">
      {t.icon === 'check' ? <Icon name="checkCircle" size={18} /> : null}
      {t.icon === 'heart' ? <Icon name="heartFill" size={16} style={{ color: 'var(--like)' }} /> : null}
      <span>{t.message}</span>
      {t.actionLabel ? (
        <button
          type="button"
          className="toast-action"
          onClick={() => {
            t.onAction?.();
            dismiss(t.id);
          }}
        >
          {t.actionLabel}
        </button>
      ) : null}
    </div>
  );
}

export function UserLine({ user, sub }: { user: User; sub?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <Avatar user={user} size={44} />
      <div className="min-w-0 flex-1">
        <div className="list-row-title flex items-center gap-1">
          <span className="truncate">{user.username}</span>
          {user.isVerified ? <VerifiedBadge size={13} /> : null}
        </div>
        <div className="list-row-sub">{sub ?? user.name}</div>
      </div>
    </div>
  );
}

export function CountText({ n, singular, plural }: { n: number; singular: string; plural?: string }) {
  return (
    <span>
      {formatCount(n)} {n === 1 ? singular : plural ?? `${singular}s`}
    </span>
  );
}

export function RelativeTime({ ts }: { ts: number }) {
  return <span>{timeAgo(ts)}</span>;
}
