import { useMemo } from 'react';
import { appStore, useApp } from '../store/useApp';
import { hashtagDescription, hashtagInfo } from '../store/selectors';
import { useUi } from '../store/uiStore';
import { openPost, useNav } from '../nav/nav';
import { formatCount, countLabel } from '../lib/format';
import { filterCss } from '../lib/presets';
import { EmptyState, ScreenHeader, SmartImage } from '../components/ui';
import { Icon } from '../components/Icon';
import { useScrollRestore } from '../components/useScroll';

export function HashtagScreen({ tag }: { tag: string }) {
  const postsMap = useApp((s) => s.posts);
  const usersMap = useApp((s) => s.users);
  const followsMap = useApp((s) => s.follows);
  const meId = useApp((s) => s.currentUserId);
  const hidden = useUi((s) => s.hiddenPostIds);
  const { ref: scrollRef, onScroll } = useScrollRestore<HTMLDivElement>(`hashtag:${tag}`);

  const info = useMemo(() => {
    void postsMap;
    void usersMap;
    void followsMap;
    const raw = hashtagInfo(appStore.getState(), tag);
    return { tag: raw.tag, posts: raw.posts.filter((p) => !hidden.includes(p.id)) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tag, postsMap, usersMap, followsMap, hidden, meId]);

  return (
    <div className="screen">
      <ScreenHeader
        title={<span className="flex items-center gap-1.5"># {info.tag}</span>}
        onBack={() => useNav.getState().pop()}
      />
      <div ref={scrollRef} className="scroll-area" onScroll={onScroll}>
        <div className="pb-nav">
          <div className="flex items-start gap-3 px-4 pt-4 pb-3">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-surf text-[26px] font-bold">
              #
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[19px] font-extrabold tracking-[-0.01em]">#{info.tag}</div>
              <div className="mt-0.5 text-[13px] text-ink2">
                {countLabel(info.posts.length, 'post')}
              </div>
              <div className="mt-1.5 text-[13.5px] leading-snug text-ink2">
                {hashtagDescription(info.tag)}
              </div>
            </div>
          </div>
          <div className="mx-4 mb-3 flex items-center gap-2 rounded-xl bg-surf px-3 py-2.5 text-[12.5px] text-ink2">
            <Icon name="info" size={16} />
            <span>Posts from accounts you follow and public accounts show up here.</span>
          </div>
          {info.posts.length === 0 ? (
            <EmptyState icon="tag" title={`No posts with #${info.tag} yet`} body="Be the first to use this tag in a caption." />
          ) : (
            <div className="grid-3">
              {info.posts.map((p) => (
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
                  <span className="tile-dim" />
                  <span className="absolute bottom-1.5 left-2 flex items-center gap-1 text-[11px] font-semibold text-white">
                    <Icon name="heartFill" size={11} /> {formatCount(p.likes.length + (p.likeBoost ?? 0))}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
