import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { ThemeMode } from '../lib/types';
import { hapticLight } from '../lib/haptics';
import { formatBytes } from '../lib/media';
import { cancelSimulations, scheduleIncomingFollowRequest } from '../lib/sim';
import { appStore, useApp } from '../store/useApp';
import { openAppDb, estimateUsage } from '../store/persist';
import { openModal, toast, useUi } from '../store/uiStore';
import { useNav } from '../nav/nav';
import { ScreenHeader, Toggle } from '../components/ui';
import { Icon, type IconName } from '../components/Icon';
import { cn } from '../lib/cn';

function Row({
  icon,
  label,
  sub,
  right,
  onClick,
  danger = false,
}: {
  icon: IconName;
  label: string;
  sub?: string;
  right?: ReactNode;
  onClick?: () => void;
  danger?: boolean;
}) {
  const content = (
    <>
      <span
        className="grid h-9 w-9 shrink-0 place-items-center rounded-full"
        style={{ background: danger ? 'color-mix(in srgb, var(--danger) 14%, transparent)' : 'var(--surface)' }}
      >
        <Icon name={icon} size={19} />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className={cn('block text-[14.5px] font-medium', danger ? 'text-danger' : 'text-ink')}>{label}</span>
        {sub ? <span className="mt-0.5 block text-[12px] leading-snug text-ink2">{sub}</span> : null}
      </span>
      {right ?? (onClick ? <Icon name="chevronRight" size={18} className="shrink-0 text-ink3" /> : null)}
    </>
  );
  if (!onClick) return <div className="flex min-h-[56px] items-center gap-3 px-4 py-2">{content}</div>;
  return (
    <button type="button" className="flex min-h-[56px] w-full items-center gap-3 px-4 py-2 text-left active:bg-surf" onClick={onClick}>
      {content}
    </button>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-line pt-1 pb-1">
      <div className="section-label">{title}</div>
      {children}
    </section>
  );
}

export function SettingsScreen() {
  const me = useApp((s) => (s.currentUserId ? s.users[s.currentUserId] : undefined));
  const settings = useApp((s) => s.settings);
  const accountCount = useApp((s) => s.sessionUserIds.length);
  const [usage, setUsage] = useState('Calculating…');
  const nav = useNav.getState();

  useEffect(() => {
    let alive = true;
    (async () => {
      const db = await openAppDb();
      if (!db) {
        if (alive) setUsage('Stored on this device');
        return;
      }
      const est = await estimateUsage(db);
      if (!alive) return;
      setUsage(est && est.usage > 0 ? `${formatBytes(est.usage)} used on this device` : 'Stored on this device');
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (!me) return null;

  const setTheme = (theme: ThemeMode) => {
    appStore.getState().updateSettings({ theme });
    hapticLight();
  };

  const onLogout = () => {
    openModal({
      type: 'confirm',
      title: 'Log out of InstaClone?',
      message: 'Your posts, stories and messages stay on this device.',
      confirmLabel: 'Log out',
      danger: true,
      onConfirm: () => {
        cancelSimulations();
        appStore.getState().logOut();
        useUi.getState().closeAllModals();
        useUi.getState().setAuthView('login');
        useNav.getState().reset();
        toast('Logged out');
      },
    });
  };

  const onReset = () => {
    openModal({
      type: 'confirm',
      title: 'Reset demo data?',
      message: "This clears what's on this device and puts the demo world back.",
      confirmLabel: 'Reset',
      danger: true,
      onConfirm: () => {
        cancelSimulations();
        appStore.getState().resetDemoData();
        useUi.getState().closeAllModals();
        useUi.getState().setAuthView('login');
        useNav.getState().reset();
        toast('Demo data restored');
      },
    });
  };

  return (
    <div className="screen">
      <ScreenHeader title="Settings" onBack={() => useNav.getState().pop()} />
      <div className="scroll-area">
        <div className="pb-10">
          <Section title="Account">
            <Row
              icon="edit"
              label="Edit profile"
              sub={me.username}
              onClick={() => nav.push({ name: 'editProfile' })}
            />
            <Row
              icon="switch"
              label="Switch account"
              sub={`${accountCount} ${accountCount === 1 ? 'account' : 'accounts'} · add or switch`}
              onClick={() => openModal({ type: 'accounts' })}
            />
            <Row
              icon="bookmark"
              label="Saved posts"
              sub="Only you can see what you save"
              onClick={() => nav.push({ name: 'saved' })}
            />
          </Section>

          <Section title="Privacy">
            <Row
              icon="lock"
              label="Private account"
              sub={
                me.isPrivate
                  ? 'Only your followers can see your posts. Turning this off accepts waiting requests.'
                  : 'New followers will need your approval.'
              }
              right={
                <Toggle
                  checked={me.isPrivate}
                  label="Private account"
                  onChange={() => {
                    const nowPrivate = appStore.getState().togglePrivate();
                    hapticLight();
                    if (nowPrivate) {
                      toast('Your account is now private');
                      scheduleIncomingFollowRequest(appStore);
                    } else {
                      toast('Your account is now public');
                    }
                  }}
                />
              }
            />
          </Section>

          <Section title="Notifications">
            <Row
              icon="heart"
              label="Likes"
              sub="Likes and story likes"
              right={
                <Toggle
                  checked={settings.notifyLikes}
                  label="Like notifications"
                  onChange={(v) => appStore.getState().updateSettings({ notifyLikes: v })}
                />
              }
            />
            <Row
              icon="comment"
              label="Comments"
              sub="Comments, mentions and story replies"
              right={
                <Toggle
                  checked={settings.notifyComments}
                  label="Comment notifications"
                  onChange={(v) => appStore.getState().updateSettings({ notifyComments: v })}
                />
              }
            />
            <Row
              icon="userPlus"
              label="Follows"
              sub="New followers and follow requests"
              right={
                <Toggle
                  checked={settings.notifyFollows}
                  label="Follow notifications"
                  onChange={(v) => appStore.getState().updateSettings({ notifyFollows: v })}
                />
              }
            />
            <Row
              icon="message"
              label="Messages"
              sub="Replies from people you talk to"
              right={
                <Toggle
                  checked={settings.notifyMessages}
                  label="Message notifications"
                  onChange={(v) => appStore.getState().updateSettings({ notifyMessages: v })}
                />
              }
            />
          </Section>

          <Section title="Appearance">
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <div className="text-[14.5px] font-medium">Theme</div>
                <div className="mt-0.5 text-[12px] text-ink2">Dark studio, paper light, or follow the phone.</div>
              </div>
              <div className="pill-tabs" role="tablist" aria-label="Theme">
                {(
                  [
                    ['dark', 'moon', 'Dark'],
                    ['light', 'sun', 'Light'],
                    ['system', 'monitor', 'System'],
                  ] as [ThemeMode, IconName, string][]
                ).map(([mode, icon, label]) => (
                  <button
                    key={mode}
                    type="button"
                    role="tab"
                    aria-selected={settings.theme === mode}
                    aria-label={label}
                    className={cn('pill-tab px-3', settings.theme === mode && 'active')}
                    onClick={() => setTheme(mode)}
                  >
                    <Icon name={icon} size={16} />
                  </button>
                ))}
              </div>
            </div>
            <Row
              icon="sparkle"
              label="Reduce motion"
              sub="Shortens animations and disables shimmer."
              right={
                <Toggle
                  checked={settings.reduceMotion}
                  label="Reduce motion"
                  onChange={(v) => appStore.getState().updateSettings({ reduceMotion: v })}
                />
              }
            />
          </Section>

          <Section title="Data">
            <Row icon="archive" label="Storage" sub={usage} />
            <Row
              icon="refresh"
              label="Reset demo data"
              sub="Put the original demo world back on this device."
              onClick={onReset}
            />
          </Section>

          <Section title="About">
            <Row icon="info" label="Version" sub="InstaClone 1.0.0 (1) · local-first v1" />
            <Row
              icon="sparkle"
              label="Built with BMAD"
              sub="10 agent workstreams · React + Capacitor · works offline"
            />
          </Section>

          <div className="px-4 pt-4">
            <button type="button" className="btn btn-danger btn-block" onClick={onLogout}>
              <Icon name="logOut" size={18} /> Log out
            </button>
            <div className="mt-3 text-center text-[12px] text-ink3">
              On this device · works offline
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
