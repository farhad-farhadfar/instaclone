import { useRef, useState } from 'react';
import type { FilterId, MusicTrack } from '../lib/types';
import { MAX_CAPTION, MAX_CAROUSEL } from '../lib/types';
import { FILTERS, MUSIC_LIBRARY, STORY_BGS, filterCss, storyBg } from '../lib/presets';
import {
  capturePhoto,
  makeVideoPoster,
  MAX_VIDEO_BYTES,
  mediaSrc,
  pickImages,
  pickVideoFile,
  storeImageBlob,
  storeVideoBlob,
} from '../lib/media';
import { schedulePostEngagement, scheduleStoryViewers } from '../lib/sim';
import { hapticLight } from '../lib/haptics';
import { appStore, useApp } from '../store/useApp';
import { openModal, toast, useUi, type CreateTab } from '../store/uiStore';
import { useNav } from '../nav/nav';
import { Icon } from '../components/Icon';
import { SmartImage } from '../components/ui';
import { cn } from '../lib/cn';

const POST_RECENTS = [
  '/media/seed/posts/aurora.jpg',
  '/media/seed/posts/coast.jpg',
  '/media/seed/posts/latte.jpg',
  '/media/seed/posts/neon.jpg',
  '/media/seed/posts/rooftop.jpg',
  '/media/seed/posts/forest.jpg',
  '/media/seed/posts/sunset.jpg',
  '/media/seed/posts/canyon.jpg',
];

const STORY_RECENTS = [
  '/media/seed/stories/morning.jpg',
  '/media/seed/stories/night.jpg',
  '/media/seed/stories/glow.jpg',
  '/media/seed/stories/city.jpg',
  '/media/seed/stories/vibes.jpg',
  '/media/seed/stories/calm.jpg',
];

const REEL_RECENTS = [
  { ref: '/media/seed/videos/flower.mp4', poster: '/media/seed/posts/garden.jpg' },
  { ref: '/media/seed/videos/rabbit.mp4', poster: '/media/seed/posts/forest.jpg' },
  { ref: '/media/seed/videos/friday.mp4', poster: '/media/seed/posts/dusk.jpg' },
  { ref: '/media/seed/videos/sunset-drive.mp4', poster: '/media/seed/posts/sunset.jpg' },
];

export function CreateScreen() {
  const initialTab = useUi((s) => s.creating?.tab ?? 'post');
  const meId = useApp((s) => s.currentUserId);
  const [tab, setTab] = useState<CreateTab>(initialTab);
  const [busy, setBusy] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Post
  const [photos, setPhotos] = useState<string[]>([]);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [filter, setFilter] = useState<FilterId>('normal');

  // Shared caption / location across post + reel
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('');

  // Story
  const [storyMode, setStoryMode] = useState<'image' | 'text'>('image');
  const [storyImage, setStoryImage] = useState<string | null>(null);
  const [storyText, setStoryText] = useState('');
  const [storyBgId, setStoryBgId] = useState(STORY_BGS[0].id);

  // Reel
  const [video, setVideo] = useState<{ ref: string; poster: string } | null>(null);
  const [music, setMusic] = useState<MusicTrack | null>(null);

  const carouselRef = useRef<HTMLDivElement>(null);
  const title = tab === 'post' ? 'New post' : tab === 'story' ? 'Add to story' : 'New reel';
  const canShare =
    !busy &&
    !sharing &&
    ((tab === 'post' && photos.length > 0) ||
      (tab === 'story' && ((storyMode === 'image' && Boolean(storyImage)) || (storyMode === 'text' && Boolean(storyText.trim())))) ||
      (tab === 'reel' && Boolean(video)));

  const hasContent =
    photos.length > 0 || Boolean(storyImage) || Boolean(storyText.trim()) || Boolean(video) || Boolean(caption.trim());

  const close = () => {
    const dismiss = () => useUi.getState().closeCreate();
    if (!hasContent) {
      dismiss();
      return;
    }
    openModal({
      type: 'confirm',
      title: 'Discard this draft?',
      message: "If you leave now, your changes won't be saved.",
      confirmLabel: 'Discard',
      danger: true,
      onConfirm: dismiss,
    });
  };

  const addPhotos = async () => {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const remaining = Math.max(0, MAX_CAROUSEL - photos.length);
      if (remaining === 0) return;
      const blobs = await pickImages(remaining);
      const refs: string[] = [];
      for (const blob of blobs) {
        refs.push(await storeImageBlob(blob));
      }
      if (refs.length) {
        setPhotos((prev) => {
          const next = [...prev, ...refs].slice(0, MAX_CAROUSEL);
          setPhotoIndex(prev.length);
          return next;
        });
      }
    } catch {
      setError("Couldn't open those photos. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const takePhoto = async () => {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const blob = await capturePhoto();
      if (blob) {
        const ref = await storeImageBlob(blob);
        if (tab === 'story') {
          setStoryMode('image');
          setStoryImage(ref);
        } else {
          setPhotos((prev) => {
            const next = [...prev, ref].slice(0, MAX_CAROUSEL);
            setPhotoIndex(prev.length);
            return next;
          });
        }
      }
    } catch {
      setError("Couldn't use the camera. Try the gallery instead.");
    } finally {
      setBusy(false);
    }
  };

  const pickStoryImage = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const blobs = await pickImages(1);
      if (blobs[0]) setStoryImage(await storeImageBlob(blobs[0]));
    } catch {
      setError("Couldn't open that photo. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const pickVideo = async () => {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const blob = await pickVideoFile();
      if (!blob) return;
      if (blob.size > MAX_VIDEO_BYTES) {
        setError('That video is over 60 MB. Pick a shorter clip.');
        return;
      }
      const ref = storeVideoBlob(blob);
      const poster = (await makeVideoPoster(blob)) ?? '/media/seed/posts/studio.jpg';
      setVideo({ ref, poster });
    } catch {
      setError("Couldn't open that video. Try another clip.");
    } finally {
      setBusy(false);
    }
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
    setPhotoIndex((idx) => Math.max(0, Math.min(idx, photos.length - 2)));
  };

  const togglePhoto = (ref: string) => {
    hapticLight();
    setPhotos((prev) => {
      if (prev.includes(ref)) return prev.filter((x) => x !== ref);
      if (prev.length >= MAX_CAROUSEL) return prev;
      const next = [...prev, ref];
      setPhotoIndex(next.length - 1);
      return next;
    });
  };

  const share = async () => {
    if (!canShare) return;
    setSharing(true);
    setError(null);
    hapticLight();
    await new Promise((resolve) => setTimeout(resolve, 420));
    const store = appStore.getState();
    const trimmedCaption = caption.trim().slice(0, MAX_CAPTION);
    const place = location || undefined;

    if (tab === 'post') {
      const id = store.createPost({
        kind: 'photo',
        media: photos,
        caption: trimmedCaption,
        location: place,
        filter,
      });
      if (!id) {
        setSharing(false);
        setError("Couldn't share that post. Try again.");
        return;
      }
      schedulePostEngagement(appStore, id);
      useUi.getState().closeCreate();
      useNav.getState().switchTab('home');
      toast('Post shared', { icon: 'check' });
      return;
    }

    if (tab === 'story') {
      const id =
        storyMode === 'image' && storyImage
          ? store.createStory({ kind: 'image', media: storyImage })
          : store.createStory({ kind: 'text', text: storyText, bg: storyBgId });
      if (!id) {
        setSharing(false);
        setError("Couldn't share that story. Try again.");
        return;
      }
      scheduleStoryViewers(appStore, id);
      useUi.getState().closeCreate();
      useNav.getState().switchTab('home');
      toast('Added to your story', { icon: 'check' });
      return;
    }

    if (!video) {
      setSharing(false);
      return;
    }
    const id = store.createPost({
      kind: 'reel',
      media: [video.poster],
      video: video.ref,
      caption: trimmedCaption,
      location: place,
      music: music ?? MUSIC_LIBRARY[0],
    });
    if (!id) {
      setSharing(false);
      setError("Couldn't share that reel. Try again.");
      return;
    }
    schedulePostEngagement(appStore, id);
    useUi.getState().closeCreate();
    useNav.getState().switchTab('reels');
    toast('Reel shared', { icon: 'check' });
  };

  const currentPhoto = photos[photoIndex] ?? photos[0];


  if (!meId) return null;

  return (
    <div className="screen" style={{ zIndex: 40, background: 'var(--bg)' }}>
      <header className="topbar compact">
        <div className="flex items-center gap-1">
          <button type="button" className="icon-btn -ml-1" aria-label="Close" onClick={close}>
            <Icon name="close" size={24} />
          </button>
          <span className="topbar-title">{title}</span>
        </div>
        <button
          type="button"
          className={cn('btn btn-sm', canShare ? 'btn-primary' : 'btn-secondary')}
          disabled={!canShare}
          onClick={share}
        >
          {sharing ? <span className="spinner" /> : null}
          {sharing ? 'Sharing…' : tab === 'story' ? 'Share story' : tab === 'reel' ? 'Share reel' : 'Share'}
        </button>
      </header>

      <div className="px-4 pt-2 pb-1">
        <div className="pill-tabs w-full">
          {(
            [
              ['post', 'Post'],
              ['story', 'Story'],
              ['reel', 'Reel'],
            ] as [CreateTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={cn('pill-tab flex-1 justify-center', tab === id && 'active')}
              aria-pressed={tab === id}
              onClick={() => {
                setTab(id);
                setError(null);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="scroll-area">
        <div className="pb-6">
          {tab === 'post' ? (
            <>
              {photos.length === 0 ? (
                <div className="create-step-media">
                  <div className="media-drop">
                    <Icon name="image" size={34} />
                    <span className="text-[14px] font-medium">Pick photos for your post</span>
                    <span className="max-w-[240px] text-center text-[12.5px] text-ink3">
                      Up to {MAX_CAROUSEL} photos. They're resized on this device before posting.
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" className="btn btn-primary grow" onClick={addPhotos} disabled={busy}>
                      {busy ? <span className="spinner" /> : <Icon name="image" size={19} />}
                      Gallery
                    </button>
                    <button type="button" className="btn btn-secondary grow" onClick={takePhoto} disabled={busy}>
                      <Icon name="camera" size={19} />
                      Camera
                    </button>
                  </div>
                  <div>
                    <div className="field-label mb-1.5">Recents on this device</div>
                    <div className="filter-strip" style={{ padding: '0 0 4px' }}>
                      {POST_RECENTS.map((ref) => {
                        const active = photos.includes(ref);
                        return (
                          <button
                            key={ref}
                            type="button"
                            className={cn('filter-item', active && 'active')}
                            aria-pressed={active}
                            aria-label={`${active ? 'Remove' : 'Add'} recent photo ${ref.split('/').pop() ?? ''}`}
                            onClick={() => togglePhoto(ref)}
                          >
                            <span className="filter-swatch relative">
                              <SmartImage src={ref} alt="" />
                              {active ? (
                                <span className="absolute inset-0 grid place-items-center bg-black/35 text-white">
                                  <Icon name="check" size={22} />
                                </span>
                              ) : null}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="create-preview" style={{ aspectRatio: '4 / 5' }}>
                    {photos.length > 1 ? (
                      <div
                        className="carousel"
                        ref={carouselRef}
                        onScroll={() => {
                          const el = carouselRef.current;
                          if (!el || el.clientWidth === 0) return;
                          setPhotoIndex(Math.round(el.scrollLeft / el.clientWidth));
                        }}
                      >
                        {photos.map((ref, i) => (
                          <div className="carousel-item" key={`${ref}-${i}`}>
                            <SmartImage
                              src={ref}
                              alt={`Photo ${i + 1} preview`}
                              style={{ filter: filterCss(filter) }}
                              eager
                            />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <SmartImage
                        src={currentPhoto}
                        alt="Post preview"
                        style={{ filter: filterCss(filter) }}
                        eager
                      />
                    )}
                    {photos.length > 1 ? (
                      <span className="pill-count tabular">
                        {photoIndex + 1}/{photos.length}
                      </span>
                    ) : null}
                  </div>

                  <div className="no-scrollbar flex gap-2.5 overflow-x-auto px-4 py-3">
                    {photos.map((ref, i) => (
                      <div key={`${ref}-${i}`} className="relative shrink-0">
                        <button
                          type="button"
                          className="block h-[66px] w-[54px] overflow-hidden rounded-[10px]"
                          style={{ outline: i === photoIndex ? '2px solid var(--text)' : 'none', outlineOffset: 1 }}
                          aria-label={`Photo ${i + 1}`}
                          aria-pressed={i === photoIndex}
                          onClick={() => {
                            setPhotoIndex(i);
                            const el = carouselRef.current;
                            if (el) el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });
                          }}
                        >
                          <SmartImage src={ref} alt="" className="h-full w-full object-cover" />
                        </button>
                        <button
                          type="button"
                          className="absolute -top-1.5 -right-1.5 grid h-6 w-6 place-items-center rounded-full border border-line bg-elev"
                          aria-label={`Remove photo ${i + 1}`}
                          onClick={() => removePhoto(i)}
                        >
                          <Icon name="close" size={13} strokeWidth={2.4} />
                        </button>
                      </div>
                    ))}
                    {photos.length < MAX_CAROUSEL ? (
                      <button
                        type="button"
                        className="grid h-[66px] w-[54px] shrink-0 place-items-center rounded-[10px] border border-dashed border-line2 text-ink2"
                        aria-label="Add more photos"
                        onClick={addPhotos}
                        disabled={busy}
                      >
                        {busy ? <span className="spinner" /> : <Icon name="plus" size={22} />}
                      </button>
                    ) : null}
                  </div>

                  <div className="px-4 pb-1">
                    <div className="field-label mb-1.5">Add more from recents</div>
                    <div className="filter-strip" style={{ padding: '0 0 4px' }}>
                      {POST_RECENTS.map((ref) => {
                        const active = photos.includes(ref);
                        return (
                          <button
                            key={ref}
                            type="button"
                            className={cn('filter-item', active && 'active')}
                            aria-pressed={active}
                            aria-label={`${active ? 'Remove' : 'Add'} recent photo ${ref.split('/').pop() ?? ''}`}
                            onClick={() => togglePhoto(ref)}
                          >
                            <span className="filter-swatch relative">
                              <SmartImage src={ref} alt="" />
                              {active ? (
                                <span className="absolute inset-0 grid place-items-center bg-black/35 text-white">
                                  <Icon name="check" size={22} />
                                </span>
                              ) : null}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="filter-strip" aria-label="Filters">
                    {FILTERS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        className={cn('filter-item', filter === f.id && 'active')}
                        aria-pressed={filter === f.id}
                        onClick={() => setFilter(f.id)}
                      >
                        <span className="filter-swatch">
                          <SmartImage
                            src={currentPhoto}
                            alt=""
                            style={{ filter: f.css === 'none' ? undefined : f.css }}
                          />
                        </span>
                        <span>{f.name}</span>
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-col gap-3 px-4 pt-1">
                    <textarea
                      className="input"
                      rows={3}
                      placeholder="Write a caption… use #hashtags and @mentions"
                      aria-label="Caption"
                      maxLength={MAX_CAPTION}
                      value={caption}
                      onChange={(e) => setCaption(e.target.value)}
                    />
                    <div className="char-count -mt-2">{caption.length}/2,200</div>
                    <button
                      type="button"
                      className="flex min-h-[48px] w-full items-center gap-2.5 rounded-xl bg-surf px-3.5 text-left"
                      onClick={() =>
                        openModal({
                          type: 'location',
                          current: location,
                          onPick: (loc) => setLocation(loc),
                        })
                      }
                    >
                      <Icon name="pin" size={19} className="text-ink2" />
                      <span className={cn('flex-1 truncate text-[14px]', location ? 'text-ink' : 'text-ink3')}>
                        {location || 'Add location'}
                      </span>
                      {location ? (
                        <span
                          role="button"
                          tabIndex={0}
                          aria-label="Clear location"
                          className="grid h-8 w-8 place-items-center rounded-full text-ink2"
                          onClick={(e) => {
                            e.stopPropagation();
                            setLocation('');
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.stopPropagation();
                              setLocation('');
                            }
                          }}
                        >
                          <Icon name="close" size={16} />
                        </span>
                      ) : (
                        <Icon name="chevronRight" size={18} className="text-ink3" />
                      )}
                    </button>
                  </div>
                </>
              )}
            </>
          ) : null}

          {tab === 'story' ? (
            <div className="flex flex-col gap-3 px-4 pt-2">
              <div className="pill-tabs self-start">
                <button
                  type="button"
                  className={cn('pill-tab', storyMode === 'image' && 'active')}
                  onClick={() => setStoryMode('image')}
                >
                  Photo
                </button>
                <button
                  type="button"
                  className={cn('pill-tab', storyMode === 'text' && 'active')}
                  onClick={() => setStoryMode('text')}
                >
                  Text
                </button>
              </div>

              {storyMode === 'image' ? (
                <>
                  <div className="media-drop" style={{ aspectRatio: '9 / 14', maxHeight: '48dvh' }}>
                    {storyImage ? (
                      <SmartImage src={storyImage} alt="Story preview" className="h-full w-full object-cover" eager />
                    ) : (
                      <>
                        <Icon name="image" size={34} />
                        <span className="text-[14px] font-medium">Pick a photo for your story</span>
                        <span className="text-[12.5px] text-ink3">Gone in 24 hours, on your device only.</span>
                      </>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button type="button" className="btn btn-primary grow" onClick={pickStoryImage} disabled={busy}>
                      {busy ? <span className="spinner" /> : <Icon name="image" size={19} />}
                      Gallery
                    </button>
                    <button type="button" className="btn btn-secondary grow" onClick={takePhoto} disabled={busy}>
                      <Icon name="camera" size={19} />
                      Camera
                    </button>
                  </div>
                  <div>
                    <div className="field-label mb-1.5">Recents on this device</div>
                    <div className="filter-strip" style={{ padding: '0 0 4px' }}>
                      {STORY_RECENTS.map((ref) => (
                        <button
                          key={ref}
                          type="button"
                          className={cn('filter-item', storyImage === ref && 'active')}
                          aria-pressed={storyImage === ref}
                          aria-label={`Use recent story photo ${ref.split('/').pop() ?? ''}`}
                          onClick={() => {
                            setStoryMode('image');
                            setStoryImage(ref);
                            hapticLight();
                          }}
                        >
                          <span className="filter-swatch relative">
                            <SmartImage src={ref} alt="" />
                            {storyImage === ref ? (
                              <span className="absolute inset-0 grid place-items-center bg-black/35 text-white">
                                <Icon name="check" size={22} />
                              </span>
                            ) : null}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div
                    className="grid min-h-[260px] place-items-center rounded-2xl p-6 text-center text-[26px] leading-tight font-bold text-white"
                    style={{ background: storyBg(storyBgId).css }}
                    aria-label="Story preview"
                  >
                    {storyText.trim() || 'Write something…'}
                  </div>
                  <textarea
                    className="input"
                    rows={3}
                    maxLength={200}
                    placeholder="Add text to your story"
                    aria-label="Story text"
                    value={storyText}
                    onChange={(e) => setStoryText(e.target.value)}
                  />
                  <div className="char-count -mt-2">{storyText.length}/200</div>
                  <div className="bg-swatch-row" aria-label="Background">
                    {STORY_BGS.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        className={cn('bg-swatch', storyBgId === b.id && 'active')}
                        style={{ background: b.css }}
                        aria-label={b.name}
                        aria-pressed={storyBgId === b.id}
                        onClick={() => setStoryBgId(b.id)}
                      />
                    ))}
                  </div>
                </>
              )}
              <p className="text-[12.5px] leading-relaxed text-ink3">
                Stories appear in the tray for 24 hours. Viewers only see it on this device.
              </p>
            </div>
          ) : null}

          {tab === 'reel' ? (
            <div className="flex flex-col gap-3 px-4 pt-2">
              {video ? (
                <div className="media-drop" style={{ aspectRatio: '9 / 14', maxHeight: '46dvh' }}>
                  <video
                    className="h-full w-full object-cover"
                    src={mediaSrc(video.ref)}
                    poster={mediaSrc(video.poster)}
                    muted
                    loop
                    autoPlay
                    playsInline
                    aria-label="Reel preview"
                  />
                </div>
              ) : (
                <div className="media-drop" style={{ aspectRatio: '9 / 14', maxHeight: '42dvh' }}>
                  <Icon name="video" size={34} />
                  <span className="text-[14px] font-medium">Pick a video for your reel</span>
                  <span className="max-w-[230px] text-center text-[12.5px] text-ink3">
                    MP4 up to 60 MB. It plays right here, offline.
                  </span>
                </div>
              )}
              <div className="flex gap-2">
                <button type="button" className="btn btn-primary grow" onClick={pickVideo} disabled={busy}>
                  {busy ? <span className="spinner" /> : <Icon name="video" size={19} />}
                  {video ? 'Change video' : 'Choose video'}
                </button>
                {video ? (
                  <button type="button" className="btn btn-secondary" onClick={() => setVideo(null)}>
                    Remove
                  </button>
                ) : null}
              </div>

              <div>
                <div className="field-label mb-1.5">Recents on this device</div>
                <div className="filter-strip" style={{ padding: '0 0 4px' }}>
                  {REEL_RECENTS.map((clip) => {
                    const active = video?.ref === clip.ref;
                    return (
                      <button
                        key={clip.ref}
                        type="button"
                        className={cn('filter-item', active && 'active')}
                        aria-pressed={active}
                        aria-label={`Use recent reel ${clip.ref.split('/').pop() ?? ''}`}
                        onClick={() => {
                          setVideo(clip);
                          hapticLight();
                        }}
                      >
                        <span className="filter-swatch relative">
                          <SmartImage src={clip.poster} alt="" />
                          {active ? (
                            <span className="absolute inset-0 grid place-items-center bg-black/35 text-white">
                              <Icon name="check" size={22} />
                            </span>
                          ) : (
                            <span className="absolute inset-0 grid place-items-center text-white">
                              <Icon name="play" size={18} />
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <textarea
                className="input"
                rows={2}
                placeholder="Write a caption…"
                aria-label="Reel caption"
                maxLength={MAX_CAPTION}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
              />
              <button
                type="button"
                className="flex min-h-[48px] w-full items-center gap-2.5 rounded-xl bg-surf px-3.5 text-left"
                onClick={() =>
                  openModal({
                    type: 'music',
                    current: music?.title,
                    onPick: (m) => setMusic(m),
                  })
                }
              >
                <Icon name="music" size={19} className="text-ink2" />
                <span className="min-w-0 flex-1">
                  <span className={cn('block truncate text-[14px]', music ? 'text-ink' : 'text-ink3')}>
                    {music ? music.title : 'Add music'}
                  </span>
                  {music ? <span className="block truncate text-[12px] text-ink2">{music.artist}</span> : null}
                </span>
                <Icon name="chevronRight" size={18} className="text-ink3" />
              </button>
              <button
                type="button"
                className="flex min-h-[48px] w-full items-center gap-2.5 rounded-xl bg-surf px-3.5 text-left"
                onClick={() =>
                  openModal({
                    type: 'location',
                    current: location,
                    onPick: (loc) => setLocation(loc),
                  })
                }
              >
                <Icon name="pin" size={19} className="text-ink2" />
                <span className={cn('flex-1 truncate text-[14px]', location ? 'text-ink' : 'text-ink3')}>
                  {location || 'Add location'}
                </span>
                <Icon name="chevronRight" size={18} className="text-ink3" />
              </button>
            </div>
          ) : null}

          {error ? (
            <div className="mx-4 mt-4 rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-[13px] text-danger" role="alert">
              {error}
            </div>
          ) : null}

          {busy ? (
            <div className="mx-4 mt-4 flex items-center gap-2 text-[13px] text-ink2">
              <span className="spinner" /> Processing on this device…
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
