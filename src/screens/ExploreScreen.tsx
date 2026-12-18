import { useEffect, useMemo, useRef, useState } from 'react';
import { appStore, useApp } from '../store/useApp';
import { explorePosts } from '../store/selectors';
import { useUi } from '../store/uiStore';
import { openPost, useNav } from '../nav/nav';
import { EXPLORE_CATEGORIES, filterCss } from '../lib/presets';
import { EmptyState, Skeleton, SmartImage } from '../components/ui';
import { Icon } from '../components/Icon';
import { useScrollRestore } from '../components/useScroll';
import { cn } from '../lib/cn';

const CHUNK = 24;
const ASPECTS = [1, 0.8, 1.25, 0.67, 1, 0.8, 1.33, 1, 0.75];

function GridSkeleton() {
  return (
    <div className="grid grid-cols-3 gap-[2px]" aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => (
        <Skeleton key={i} className="w-full rounded-none" style={{ aspectRatio: ASPECTS[i % ASPECTS.length] }} />
      ))}
    </div>
  );
}

export function ExploreScreen() {
  const meId = useApp((s) => s.currentUserId);
  const postsMap = useApp((s) => s.posts);
  const usersMap = useApp((s) => s.users);
  const followsMap = useApp((s) => s.follows);
  const hidden = useUi((s) => s.hiddenPostIds);
  const [category, setCategory] = useState('all');
  const [booting, setBooting] = useState(true);
  const [limit, setLimit] = useState(CHUNK);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const { ref: scrollRef, onScroll } = useScrollRestore<HTMLDivElement>('explore');

  useEffect(() => {
    const t = setTimeout(() => setBooting(false), 260);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    setLimit(CHUNK);
  }, [category]);

  const posts = useMemo(() => {
    void postsMap;
    void usersMap;
    void followsMap;
    return explorePosts(appStore.getState(), category).filter((p) => !hidden.includes(p.id));
  }, [category, postsMap, usersMap, followsMap, hidden, meId]);

  useEffect(() => {
    if (booting || limit >= posts.length) return;
    const el = sentinelRef.current;
    const root = scrollRef.current;
    if (!el || !root || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setLimit((l) => Math.min(posts.length, l + CHUNK));
        }
      },
      { root, rootMargin: '500px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [booting, limit, posts.length, scrollRef]);

  if (!meId) return null;

  return (
    <div className="screen">
      <header className="topbar compact">
        <button
          type="button"
          className="input flex flex-1 items-center gap-2.5 text-left"
          style={{ height: 40, borderRadius: 12 }}
          onClick={() => useNav.getState().push({ name: 'search' })}
          aria-label="Search"
        >
          <Icon name="search" size={19} className="text-ink2" />
          <span className="text-[14px] text-ink3">Search</span>
        </button>
      </header>

      <div className="no-scrollbar flex gap-2 overflow-x-auto px-3.5 py-2.5" role="tablist" aria-label="Explore categories">
        {EXPLORE_CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={category === c.id}
            className={cn('chip', category === c.id && 'active')}
            onClick={() => setCategory(c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div ref={scrollRef} className="scroll-area" onScroll={onScroll}>
        <div className="pb-nav">
          {booting ? (
            <GridSkeleton />
          ) : posts.length === 0 ? (
            <EmptyState
              icon="compass"
              title="Nothing to explore yet"
              body="Try another category, or follow a few more people."
              action={
                <button type="button" className="btn btn-secondary" onClick={() => setCategory('all')}>
                  Show all
                </button>
              }
            />
          ) : (
            <>
              <div className="mosaic">
                {posts.slice(0, limit).map((p, i) => (
                  <button
                    key={p.id}
                    type="button"
                    className="mosaic-tile"
                    style={{ aspectRatio: ASPECTS[i % ASPECTS.length] }}
                    onClick={() => openPost(p.id)}
                    aria-label={p.caption || 'Open post'}
                  >
                    <SmartImage
                      src={p.media[0]}
                      alt=""
                      className="h-full w-full object-cover"
                      style={{ filter: filterCss(p.filter) }}
                    />
                    {p.kind === 'reel' ? (
                      <span className="tile-glyph">
                        <Icon name="reels" size={16} />
                      </span>
                    ) : p.media.length > 1 ? (
                      <span className="tile-glyph">
                        <Icon name="grid" size={13} />
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>
              {limit < posts.length ? <div ref={sentinelRef} className="h-10" aria-hidden="true" /> : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
