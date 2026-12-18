import { useState, type FormEvent } from 'react';
import { appStore, useApp } from '../store/useApp';
import { useNav } from '../nav/nav';
import { toast } from '../store/uiStore';
import { Avatar, ScreenHeader } from '../components/ui';
import { Icon } from '../components/Icon';
import { capturePhoto, pickImages, storeImageBlob } from '../lib/media';
import { hapticLight } from '../lib/haptics';
import { MAX_BIO } from '../lib/types';
import { cn } from '../lib/cn';

export function EditProfileScreen() {
  const me = useApp((s) => (s.currentUserId ? s.users[s.currentUserId] : undefined));
  const [name, setName] = useState(me?.name ?? '');
  const [username, setUsername] = useState(me?.username ?? '');
  const [website, setWebsite] = useState(me?.website ?? '');
  const [bio, setBio] = useState(me?.bio ?? '');
  const [pronouns, setPronouns] = useState(me?.pronouns ?? '');
  const [avatar, setAvatar] = useState(me?.avatar ?? '');
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!me) return null;

  const pickAvatar = async (source: 'gallery' | 'camera') => {
    if (busy) return;
    setBusy(true);
    try {
      const blob = source === 'camera' ? await capturePhoto() : (await pickImages(1))[0] ?? null;
      if (blob) {
        const ref = await storeImageBlob(blob);
        setAvatar(ref);
      }
    } catch {
      toast("Couldn't open that photo");
    } finally {
      setBusy(false);
    }
  };

  const save = (e?: FormEvent) => {
    e?.preventDefault();
    const res = appStore.getState().updateProfile({ name, username, bio, website, pronouns, avatar });
    if (!res.ok) {
      setErrors({ [res.field ?? 'form']: res.error ?? 'Check your details.' });
      return;
    }
    setErrors({});
    hapticLight();
    toast('Profile updated');
    useNav.getState().pop();
  };

  const preview = { id: me.id, name: name || me.name, avatar };

  return (
    <div className="screen">
      <ScreenHeader title="Edit profile" onBack={() => useNav.getState().pop()} />

      <div className="scroll-area">
        <form onSubmit={save} noValidate className="flex flex-col gap-4 px-4 pt-5 pb-10">
          <div className="flex flex-col items-center gap-2.5">
            <Avatar user={preview} size={92} ring />
            <div className="flex gap-2">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={busy}
                onClick={() => pickAvatar('gallery')}
              >
                {busy ? <span className="spinner" /> : <Icon name="image" size={16} />}
                Choose photo
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={busy}
                onClick={() => pickAvatar('camera')}
              >
                <Icon name="camera" size={16} />
                Camera
              </button>
            </div>
            <button
              type="button"
              className="text-[13px] font-semibold text-accent"
              onClick={() => setAvatar('')}
            >
              Remove photo
            </button>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="edit-name">
              Name
            </label>
            <input
              id="edit-name"
              className={cn('input', errors.name && 'error')}
              value={name}
              maxLength={50}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
            />
            {errors.name ? (
              <div className="field-error" role="alert">
                {errors.name}
              </div>
            ) : null}
          </div>

          <div className="field">
            <label className="field-label" htmlFor="edit-username">
              Username
            </label>
            <input
              id="edit-username"
              className={cn('input', errors.username && 'error')}
              value={username}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              onChange={(e) => setUsername(e.target.value)}
            />
            {errors.username ? (
              <div className="field-error" role="alert">
                {errors.username}
              </div>
            ) : (
              <div className="text-[11.5px] text-ink3">3–24 characters: letters, numbers, periods, underscores.</div>
            )}
          </div>

          <div className="field">
            <label className="field-label" htmlFor="edit-website">
              Website
            </label>
            <input
              id="edit-website"
              className={cn('input', errors.website && 'error')}
              value={website}
              placeholder="yourname.codes"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              onChange={(e) => setWebsite(e.target.value)}
            />
            {errors.website ? (
              <div className="field-error" role="alert">
                {errors.website}
              </div>
            ) : null}
          </div>

          <div className="field">
            <label className="field-label" htmlFor="edit-bio">
              Bio
            </label>
            <textarea
              id="edit-bio"
              className={cn('input', errors.bio && 'error')}
              rows={3}
              value={bio}
              maxLength={MAX_BIO}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell people a little about you"
            />
            <div className="char-count">
              {bio.length}/{MAX_BIO}
            </div>
            {errors.bio ? (
              <div className="field-error" role="alert">
                {errors.bio}
              </div>
            ) : null}
          </div>

          <div className="field">
            <label className="field-label" htmlFor="edit-pronouns">
              Pronouns
            </label>
            <input
              id="edit-pronouns"
              className="input"
              value={pronouns}
              placeholder="she/her, he/him, they/them"
              maxLength={20}
              onChange={(e) => setPronouns(e.target.value)}
            />
          </div>

          {errors.form ? (
            <div className="field-error" role="alert">
              {errors.form}
            </div>
          ) : null}

          <button type="submit" className="btn btn-primary btn-block mt-1">
            Save changes
          </button>
        </form>
      </div>
    </div>
  );
}
