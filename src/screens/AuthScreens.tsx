import { useMemo, useState, type FormEvent } from 'react';
import { appStore, useApp } from '../store/useApp';
import { markOnboarded, toast, useUi } from '../store/uiStore';
import { useNav } from '../nav/nav';
import { Avatar, AVATAR_PRESET_COUNT, avatarGradientAt, SmartImage } from '../components/ui';
import { Icon } from '../components/Icon';
import { hapticLight } from '../lib/haptics';
import { pickImages, storeImageBlob } from '../lib/media';
import { DEMO_PASSWORD } from '../lib/types';
import { cn } from '../lib/cn';

function finishAuth(message: string): void {
  markOnboarded();
  useNav.getState().reset();
  hapticLight();
  toast(message);
}

function PasswordInput({
  id,
  value,
  onChange,
  placeholder = 'Password',
  error,
  autoComplete = 'current-password',
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  error?: string;
  autoComplete?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <div className="relative">
        <input
          id={id}
          className={cn('input pr-12', error && 'error')}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <button
          type="button"
          className="absolute top-0 right-0 grid h-12 w-12 place-items-center text-ink3"
          aria-label={show ? 'Hide password' : 'Show password'}
          onClick={() => setShow((s) => !s)}
        >
          <Icon name={show ? 'eyeOff' : 'eye'} size={20} />
        </button>
      </div>
      {error ? (
        <div className="field-error" id={`${id}-error`} role="alert">
          {error}
        </div>
      ) : null}
    </div>
  );
}

function Onboarding() {
  const setView = useUi((s) => s.setAuthView);
  return (
    <div className="auth-screen">
      <div className="auth-orb" style={{ width: 280, height: 280, background: '#ff7a00', top: -90, right: -80 }} />
      <div className="auth-orb" style={{ width: 300, height: 300, background: '#7638fa', bottom: -110, left: -100 }} />
      <div className="auth-orb" style={{ width: 200, height: 200, background: '#ff0069', top: '38%', right: -90 }} />

      <div className="relative flex flex-1 flex-col">
        <div className="flex items-center gap-2">
          <span className="wordmark-spark">
            <Icon name="camera" size={15} />
          </span>
          <span className="wordmark">InstaClone</span>
        </div>

        <div className="flex flex-1 items-center justify-center py-6">
          <div className="relative h-[250px] w-[300px]">
            <div className="absolute top-3 left-0 h-[168px] w-[124px] -rotate-[9deg] overflow-hidden rounded-[22px] border border-line bg-surface p-1.5 shadow-[0_22px_44px_rgba(0,0,0,0.45)]">
              <div className="h-[108px] w-full overflow-hidden rounded-[16px]">
                <SmartImage src="/media/seed/posts/aurora.jpg" alt="" className="h-full w-full object-cover" eager />
              </div>
              <div className="mt-2 flex items-center gap-1.5 px-1">
                <span className="h-5 w-5 rounded-full bg-surf2" />
                <span className="h-1.5 w-14 rounded-full bg-surf2" />
              </div>
              <div className="mt-1.5 flex gap-2 px-1">
                <Icon name="heartFill" size={13} style={{ color: 'var(--like)' }} />
                <Icon name="comment" size={13} className="text-ink2" />
                <Icon name="send" size={13} className="text-ink2" />
              </div>
            </div>

            <div className="absolute top-8 right-2 h-[190px] w-[126px] rotate-[6deg] overflow-hidden rounded-[22px] border border-line bg-surface p-1.5 shadow-[0_22px_44px_rgba(0,0,0,0.45)]">
              <div className="relative h-[124px] w-full overflow-hidden rounded-[16px]">
                <SmartImage src="/media/seed/posts/sunset.jpg" alt="" className="h-full w-full object-cover" eager />
                <span className="absolute inset-0 grid place-items-center bg-black/25 text-white">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-black/50">
                    <Icon name="play" size={16} />
                  </span>
                </span>
              </div>
              <div className="mt-2 flex items-center gap-1.5 px-1">
                <Icon name="heartFill" size={12} style={{ color: 'var(--like)' }} />
                <span className="text-[10px] font-semibold">7,412</span>
                <span className="ml-auto text-[10px] text-ink2">Reels</span>
              </div>
            </div>

            <div className="absolute top-[86px] left-1/2 z-10 -translate-x-1/2">
              <span className="story-ring inline-grid">
                <span className="inner">
                  <Avatar user={{ id: 'u_sara', name: 'Sara Rahimi', avatar: '/media/seed/avatars/u9.jpg' }} size={64} />
                </span>
              </span>
              <span className="absolute -right-1 -bottom-0.5 grid h-6 w-6 place-items-center rounded-full border-2 border-bg bg-accent text-white">
                <Icon name="plus" size={13} strokeWidth={2.6} />
              </span>
            </div>

            <div className="absolute bottom-0 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full border border-line bg-elev px-3.5 py-1.5 whitespace-nowrap shadow-[0_10px_26px_rgba(0,0,0,0.35)]">
              <Icon name="heartFill" size={13} style={{ color: 'var(--like)' }} />
              <span className="text-[12px] font-semibold">1,284 likes</span>
              <span className="faint text-[12px]">·</span>
              <span className="text-[12px] text-ink2">offline</span>
            </div>
          </div>
        </div>

        <h1 className="text-[28px] leading-[1.12] font-extrabold tracking-[-0.02em]">
          Your moments,
          <br />
          on your device.
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-ink2">
          Stories, reels and DMs that work with the network off. Nothing leaves this phone.
        </p>

        <div className="mt-5 flex flex-col gap-2.5">
          {(
            [
              ['sparkle', 'Stories that feel alive', 'Rings, replies, viewers — 24h and gone.'],
              ['reels', 'Reels that autoplay offline', 'Muted until you tap, saved on the phone.'],
              ['message', 'DMs and notes that stay private', 'Every message lives only on this device.'],
            ] as const
          ).map(([icon, title, body]) => (
            <div key={title} className="flex items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surf text-ink">
                <Icon name={icon} size={18} />
              </span>
              <div className="min-w-0">
                <div className="text-[14px] font-semibold">{title}</div>
                <div className="text-[12.5px] text-ink2">{body}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-7 flex flex-col gap-2">
          <button type="button" className="btn btn-aurora btn-block" onClick={() => setView('signup')}>
            Create your account
          </button>
          <button type="button" className="btn btn-ghost btn-block" onClick={() => setView('login')}>
            I already have an account
          </button>
        </div>
        <div className="mt-4 text-center text-[12px] text-ink3">On this device · works offline</div>
      </div>
    </div>
  );
}

function DemoAccounts({ onDone }: { onDone: (message: string) => void }) {
  const users = useApp((s) => s.users);
  const demo = useMemo(
    () =>
      ['u_sara', 'u_ava', 'u_liam', 'u_mina']
        .map((id) => users[id])
        .filter((u): u is NonNullable<typeof u> => Boolean(u)),
    [users],
  );
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="field-label">Try a demo account</span>
        <span className="text-[11.5px] text-ink3">one tap · password {DEMO_PASSWORD}</span>
      </div>
      <div className="flex gap-3">
        {demo.map((u) => (
          <button
            key={u.id}
            type="button"
            className="flex min-w-0 flex-1 flex-col items-center gap-1.5"
            onClick={() => {
              const res = appStore.getState().logInAs(u.id);
              if (res.ok) onDone(`Welcome, @${u.username}`);
            }}
          >
            <Avatar user={u} size={56} ring />
            <span className="max-w-full truncate text-[11.5px] text-ink2">@{u.username}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Login({ addingAccount, onCancelAdd }: { addingAccount: boolean; onCancelAdd: () => void }) {
  const setView = useUi((s) => s.setAuthView);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<{ field?: string; message: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!username.trim()) {
      setError({ field: 'username', message: 'Enter your username.' });
      return;
    }
    if (!password) {
      setError({ field: 'password', message: 'Enter your password.' });
      return;
    }
    setBusy(true);
    const res = appStore.getState().logIn(username, password);
    setBusy(false);
    if (!res.ok) {
      setError({ field: res.field, message: res.error ?? "That username and password don't match." });
      return;
    }
    setError(null);
    finishAuth(`Welcome back, @${username.trim().replace(/^@/, '').toLowerCase()}`);
  };

  return (
    <div className="auth-screen">
      <div className="auth-orb" style={{ width: 240, height: 240, background: '#ff0069', top: -100, left: -70 }} />
      <div className="relative flex flex-1 flex-col">
        {addingAccount ? (
          <button type="button" className="btn-link mb-4 self-start" onClick={onCancelAdd}>
            <Icon name="chevronLeft" size={18} /> Back to the app
          </button>
        ) : null}

        <div className="mt-2 mb-7 flex flex-col items-center text-center">
          <span className="wordmark-spark mb-4 h-12 w-12 rounded-2xl">
            <Icon name="camera" size={24} />
          </span>
          <span className="wordmark mb-2 text-[38px]">InstaClone</span>
          <p className="text-[15px] text-ink2">Log in to see what your people posted.</p>
        </div>

        <form onSubmit={submit} noValidate className="flex flex-col gap-3">
          <div>
            <input
              className={cn('input', error?.field === 'username' && 'error')}
              placeholder="Username"
              aria-label="Username"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
            {error?.field === 'username' ? (
              <div className="field-error" role="alert">
                {error.message}
              </div>
            ) : null}
          </div>
          <div>
            <PasswordInput id="login-password" value={password} onChange={setPassword} error={error?.field === 'password' ? error.message : undefined} />
          </div>
          {error && !error.field ? (
            <div className="field-error" role="alert">
              {error.message}
            </div>
          ) : null}
          <button type="submit" className="btn btn-primary btn-block mt-1" disabled={busy}>
            {busy ? <span className="spinner" /> : null}
            Log in
          </button>
          <button
            type="button"
            className="btn-link self-center py-1"
            onClick={() => toast(`Demo accounts use the password ${DEMO_PASSWORD}.`)}
          >
            Forgot password?
          </button>
        </form>

        <div className="my-6 flex items-center gap-3">
          <hr className="divider grow" />
          <span className="text-[12px] font-semibold text-ink3">OR</span>
          <hr className="divider grow" />
        </div>

        <DemoAccounts onDone={finishAuth} />

        <div className="mt-auto pt-8 text-center text-[14px] text-ink2">
          Don't have an account?{' '}
          <button type="button" className="btn-link" onClick={() => setView('signup')}>
            Sign up
          </button>
        </div>
      </div>
    </div>
  );
}

function Signup({ addingAccount, onCancelAdd }: { addingAccount: boolean; onCancelAdd: () => void }) {
  const setView = useUi((s) => s.setAuthView);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [avatar, setAvatar] = useState<string>('grad:0');
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const pickAvatar = async () => {
    try {
      const blobs = await pickImages(1);
      if (blobs[0]) {
        const ref = await storeImageBlob(blobs[0]);
        setAvatar(ref);
      }
    } catch {
      toast("Couldn't open the gallery");
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    const res = appStore.getState().signUp({ name, username, password, avatar });
    setBusy(false);
    if (!res.ok) {
      setErrors({ [res.field ?? 'form']: res.error ?? 'Check your details.' });
      return;
    }
    setErrors({});
    finishAuth(`Welcome to InstaClone, @${username.trim().replace(/^@/, '').toLowerCase()}`);
  };

  const preview = { id: 'preview', name: name || 'New user', avatar };

  return (
    <div className="auth-screen">
      <div className="auth-orb" style={{ width: 240, height: 240, background: '#0095f6', top: -110, right: -70 }} />
      <div className="relative flex flex-1 flex-col">
        {addingAccount ? (
          <button type="button" className="btn-link mb-4 self-start" onClick={onCancelAdd}>
            <Icon name="chevronLeft" size={18} /> Back to the app
          </button>
        ) : (
          <button type="button" className="icon-btn mb-2 -ml-2 self-start" aria-label="Back" onClick={() => setView('onboarding')}>
            <Icon name="chevronLeft" size={26} />
          </button>
        )}

        <h1 className="text-[26px] leading-tight font-extrabold tracking-[-0.02em]">Create your account</h1>
        <p className="mt-1.5 mb-6 text-[14.5px] leading-relaxed text-ink2">
          Everything stays on this device. You can add another account later.
        </p>

        <div className="mb-5 flex items-center gap-4">
          <Avatar user={preview} size={72} ring />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <button type="button" className="btn btn-secondary btn-sm self-start" onClick={pickAvatar}>
              <Icon name="camera" size={16} /> Choose photo
            </button>
            <div className="flex gap-1.5">
              {Array.from({ length: AVATAR_PRESET_COUNT }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Avatar color ${i + 1}`}
                  aria-pressed={avatar === `grad:${i}`}
                  onClick={() => setAvatar(`grad:${i}`)}
                  className="h-6 w-6 rounded-full"
                  style={{
                    background: avatarGradientAt(i),
                    boxShadow: avatar === `grad:${i}` ? '0 0 0 2px var(--bg), 0 0 0 4px var(--text)' : 'none',
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        <form onSubmit={submit} noValidate className="flex flex-col gap-3">
          <div>
            <input
              className={cn('input', errors.name && 'error')}
              placeholder="Full name"
              aria-label="Full name"
              autoComplete="name"
              value={name}
              maxLength={50}
              onChange={(e) => setName(e.target.value)}
            />
            {errors.name ? (
              <div className="field-error" role="alert">
                {errors.name}
              </div>
            ) : null}
          </div>
          <div>
            <input
              className={cn('input', errors.username && 'error')}
              placeholder="Username"
              aria-label="Username"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
            {errors.username ? (
              <div className="field-error" role="alert">
                {errors.username}
                <span className="ml-1 text-ink2">Try {username.trim().replace(/[^a-z0-9._]/gi, '').toLowerCase() || 'yourname'}.photo</span>
              </div>
            ) : (
              <div className="mt-1 text-[11.5px] text-ink3">3–24 characters: letters, numbers, periods, underscores.</div>
            )}
          </div>
          <PasswordInput
            id="signup-password"
            value={password}
            onChange={setPassword}
            placeholder="Password (6+ characters)"
            error={errors.password}
            autoComplete="new-password"
          />
          {errors.form ? (
            <div className="field-error" role="alert">
              {errors.form}
            </div>
          ) : null}
          <button type="submit" className="btn btn-aurora btn-block mt-2" disabled={busy}>
            {busy ? <span className="spinner" /> : null}
            Create account
          </button>
        </form>

        <div className="mt-auto pt-8 text-center text-[14px] text-ink2">
          Already have an account?{' '}
          <button type="button" className="btn-link" onClick={() => setView('login')}>
            Log in
          </button>
        </div>
      </div>
    </div>
  );
}

export function AuthScreens() {
  const view = useUi((s) => s.authView);
  const setView = useUi((s) => s.setAuthView);
  const sessionIds = useApp((s) => s.sessionUserIds);
  const addingAccount = useApp((s) => s.currentUserId === null && s.sessionUserIds.length > 0);

  const onCancelAdd = () => {
    const next = appStore.getState().sessionUserIds[0] ?? sessionIds[0];
    if (next) appStore.getState().switchAccount(next);
    setView('login');
  };

  if (view === 'onboarding') return <Onboarding key="onboarding" />;
  if (view === 'signup') return <Signup key="signup" addingAccount={addingAccount} onCancelAdd={onCancelAdd} />;
  return <Login key="login" addingAccount={addingAccount} onCancelAdd={onCancelAdd} />;
}

