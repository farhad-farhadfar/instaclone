import { useMemo } from 'react';
import { appStore, useApp } from '../store/useApp';
import { savedPosts } from '../store/selectors';
import { openPost, useNav } from '../nav/nav';
import { filterCss } from '../lib/presets';
import { EmptyState, ScreenHeader, SmartImage } from '../components/ui';
import { Icon } from '../components/Icon';
import { useScrollRestore } from '../components/useScroll';

export function SavedScreen() {
  const meId = useApp((s) => s.currentUserId);
  const postsMap = useApp((s) => s.posts);
  const savesMap = useApp((s) => s.saves);
  const { ref: scrollRef, onScroll } = useScrollRestore<HTMLDivElement>('saved');

  const posts = useMemo(() => {
    void postsMap;
    void savesMap;
    return savedPosts(appStore.getState(), meId ?? '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meId, postsMap, savesMap]);

  if (!meId) return null;

  return (
    <div className="screen">
      <ScreenHeader title="Saved" onBack={() => useNav.getState().pop()} />
      <div ref={scrollRef} className="scroll-area" onScroll={onScroll}>
        <div className="pb-10">
          {posts.length === 0 ? (
            <EmptyState
              icon="bookmark"
              title="No saved posts yet"
              body="Tap the bookmark on any post and it lands here, only for you."
            />
          ) : (
            <div className="grid-3">
              {posts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="grid-tile"
                  onClick={() => openPost(p.id)}
                  aria-label={p.caption || 'Open post'}
                >
                  <SmartImage src={p.media[0]} alt="" style={{ filter: filterCss(p.filter) }} />
                  {p.kind === 'reel' ? (
                    <span className="tile-glyph">
                      <Icon name="reels" size={15} />
                    </span>
                  ) : p.media.length > 1 ? (
                    <span className="tile-glyph">
                      <Icon name="grid" size={13} />
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
