import { useEffect, useMemo, useRef, useState } from 'react';
import { appStore, useApp } from '../store/useApp';
import { emptySearch, explorePosts, search, suggestedUsers } from '../store/selectors';
import { openHashtag, openPost, openUser, useNav } from '../nav/nav';
import { formatCount } from '../lib/format';
import { filterCss } from '../lib/presets';
import { Avatar, EmptyState, FollowButton, SmartImage, VerifiedBadge } from '../components/ui';
import { Icon } from '../components/Icon';
import { useScrollRestore } from '../components/useScroll';
import { cn } from '../lib/cn';

type ResultTab = 'accounts' | 'tags' | 'places' | 'posts';

function TrendingList({ onPick }: { onPick: (tag: string) => void }) {
  const postsMap = useApp((s) => s.posts);
  const followsMap = useApp((s) => s.follows);
  const usersMap = useApp((s) => s.users);
  const meId = useApp((s) => s.currentUserId);
  const tags = useMemo(() => {
    void postsMap;
    void followsMap;
    void usersMap;
    const counts = new Map<string, number>();
    for (const p of explorePosts(appStore.getState(), 'all')) {
      for (const t of p.hashtags) counts.set(t, (counts.get(t) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [postsMap, followsMap, usersMap, meId]);
  if (!tags.length) return null;
  return (
    <section>
      <div className="section-label">Trending now</div>
      {tags.map((t, i) => (
        <button key={t.tag} type="button" className="list-row" onClick={() => onPick(t.tag)}>
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-surf text-[17px] font-semibold">
            #
          </span>
          <span className="list-row-text">
            <span className="list-row-title">#{t.tag}</span>
            <span className="list-row-sub">
              {formatCount(t.count)} {t.count === 1 ? 'post' : 'posts'} · #{i + 1} trending
            </span>
          </span>
          <Icon name="chevronRight" size={18} className="text-ink3" />
        </button>
      ))}
    </section>
  );
}

function RecentList({ onPick }: { onPick: (term: string) => void }) {
  const recent = useApp((s) => s.recentSearches);
  if (!recent.length) return null;
  return (
    <section>
      <div className="flex items-center justify-between px-4 pt-4 pb-1">
        <span className="text-[12px] font-bold tracking-[0.06em] text-ink3 uppercase">Recent</span>
        <button
          type="button"
          className="text-[13px] font-semibold text-accent"
          onClick={() => appStore.getState().clearRecentSearches()}
        >
          Clear all
        </button>
      </div>
      {recent.map((term) => (
        <div key={term} className="flex items-center">
          <button type="button" className="list-row flex-1" onClick={() => onPick(term)}>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surf text-ink2">
              <Icon name="clock" size={18} />
            </span>
            <span className="list-row-text">
              <span className="list-row-title font-medium">{term}</span>
            </span>
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label={`Remove ${term} from recent searches`}
            onClick={() => appStore.getState().removeRecentSearch(term)}
          >
            <Icon name="close" size={18} />
          </button>
        </div>
      ))}
    </section>
  );
}

function SuggestedGrid() {
  const meId = useApp((s) => s.currentUserId);
  const usersMap = useApp((s) => s.users);
  const followsMap = useApp((s) => s.follows);
  const requests = useApp((s) => s.followRequests);
  const list = useMemo(() => {
    void usersMap;
    void followsMap;
    void requests;
    return suggestedUsers(appStore.getState(), meId, 8);
  }, [meId, usersMap, followsMap, requests]);
  if (!list.length) return null;
  return (
    <section className="pt-2">
      <div className="section-label">Accounts for you</div>
      <div className="sheet-grid-4 px-4">
        {list.map((u) => (
          <button
            key={u.id}
            type="button"
            className="sheet-user-pick"
            onClick={() => openUser(u.id)}
          >
            <Avatar user={u} size={56} ring />
            <span className="name font-medium text-ink">{u.username}</span>
            <span className="max-w-full truncate text-[11px] text-ink3">{u.name}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

export function SearchScreen() {
  const meId = useApp((s) => s.currentUserId);
  const postsMap = useApp((s) => s.posts);
  const usersMap = useApp((s) => s.users);
  const commentsMap = useApp((s) => s.comments);
  const followsMap = useApp((s) => s.follows);
  const [query, setQuery] = useState('');
  const [term, setTerm] = useState('');
  const [tab, setTab] = useState<ResultTab>('accounts');
  const inputRef = useRef<HTMLInputElement>(null);
  const { ref: scrollRef, onScroll } = useScrollRestore<HTMLDivElement>('search');

  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 120);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setTerm(query), 180);
    return () => clearTimeout(t);
  }, [query]);

  const trimmed = term.trim();

  const results = useMemo(() => {
    void postsMap;
    void usersMap;
    void commentsMap;
    void followsMap;
    if (!trimmed) return emptySearch();
    return search(appStore.getState(), trimmed, meId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trimmed, postsMap, usersMap, commentsMap, followsMap, meId]);

  const hasResults =
    results.accounts.length + results.tags.length + results.places.length + results.posts.length > 0;

  useEffect(() => {
    if (!trimmed) return;
    if (tab === 'accounts' && results.accounts.length) return;
    if (tab === 'tags' && results.tags.length) return;
    if (tab === 'places' && results.places.length) return;
    if (tab === 'posts' && results.posts.length) return;
    if (results.accounts.length) setTab('accounts');
    else if (results.tags.length) setTab('tags');
    else if (results.places.length) setTab('places');
    else if (results.posts.length) setTab('posts');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trimmed, results.accounts.length, results.tags.length, results.places.length, results.posts.length]);

  if (!meId) return null;

  const remember = (q: string) => {
    const value = q.trim();
    if (value) appStore.getState().addRecentSearch(value);
  };

  const pickTag = (tag: string) => {
    remember(`#${tag}`);
    openHashtag(tag);
  };

  const pickAccount = (id: string) => {
    const u = usersMap[id];
    if (u) remember(`@${u.username}`);
    openUser(id);
  };

  const pickPost = (id: string) => {
    if (trimmed) remember(trimmed);
    openPost(id);
  };

  const useQuery = (q: string) => {
    setQuery(q);
    inputRef.current?.focus();
  };

  return (
    <div className="screen">
      <header className="topbar compact">
        <div className="flex flex-1 items-center gap-1">
          <button
            type="button"
            className="icon-btn -ml-1"
            aria-label="Go back"
            onClick={() => useNav.getState().pop()}
          >
            <Icon name="chevronLeft" size={26} />
          </button>
          <div className="input flex flex-1 items-center gap-2" style={{ height: 40, borderRadius: 12 }}>
            <Icon name="search" size={18} className="shrink-0 text-ink2" />
            <input
              ref={inputRef}
              className="min-w-0 flex-1 bg-transparent text-[14.5px] outline-none"
              style={{ border: 0, outline: 'none', background: 'transparent' }}
              placeholder="Search people, #tags, places"
              aria-label="Search"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && query.trim()) {
                  remember(query);
                  inputRef.current?.blur();
                }
              }}
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear search"
                className="grid h-8 w-8 place-items-center rounded-full text-ink2"
                onClick={() => {
                  setQuery('');
                  setTerm('');
                  inputRef.current?.focus();
                }}
              >
                <Icon name="close" size={16} />
              </button>
            ) : null}
          </div>
        </div>
      </header>

      <div ref={scrollRef} className="scroll-area" onScroll={onScroll}>
        <div className="pb-nav">
          {!trimmed ? (
            <>
              <RecentList onPick={useQuery} />
              <TrendingList onPick={pickTag} />
              <SuggestedGrid />
            </>
          ) : !hasResults ? (
            <EmptyState
              icon="search"
              title={`No results for "${results.query}"`}
              body="Try a name, a username or a #tag."
              action={
                <button type="button" className="btn btn-secondary" onClick={() => setQuery('')}>
                  Clear search
                </button>
              }
            />
          ) : (
            <>
              <div className="seg-tabs" role="tablist" aria-label="Search results">
                {(
                  [
                    ['accounts', 'Accounts', results.accounts.length],
                    ['tags', 'Tags', results.tags.length],
                    ['places', 'Places', results.places.length],
                    ['posts', 'Posts', results.posts.length],
                  ] as [ResultTab, string, number][]
                ).map(([id, label, count]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={tab === id}
                    className={cn('seg-tab text-[13px] font-semibold', tab === id && 'active')}
                    onClick={() => setTab(id)}
                  >
                    {label}
                    <span className="ml-1 text-[11px] opacity-70">{count}</span>
                  </button>
                ))}
              </div>

              {tab === 'accounts' ? (
                results.accounts.length === 0 ? (
                  <EmptyState icon="users" title="No accounts found" body="Try another name or username." />
                ) : (
                  results.accounts.map((u) => (
                    <div key={u.id} className="list-row">
                      <button
                        type="button"
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                        onClick={() => pickAccount(u.id)}
                      >
                        <Avatar user={u} size={44} />
                        <span className="min-w-0 flex-1">
                          <span className="list-row-title flex items-center gap-1">
                            <span className="truncate">{u.username}</span>
                            {u.isVerified ? <VerifiedBadge size={13} /> : null}
                          </span>
                          <span className="list-row-sub">
                            {u.name} · {formatCount((u.followerBoost ?? 0) + followerAdd(u.id))} followers
                          </span>
                        </span>
                      </button>
                      <FollowButton userId={u.id} size="sm" />
                    </div>
                  ))
                )
              ) : null}

              {tab === 'tags' ? (
                results.tags.length === 0 ? (
                  <EmptyState icon="tag" title="No tags found" body="Try another keyword." />
                ) : (
                  results.tags.map((t) => (
                    <button key={t.tag} type="button" className="list-row" onClick={() => pickTag(t.tag)}>
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-surf text-[17px] font-semibold">
                        #
                      </span>
                      <span className="list-row-text">
                        <span className="list-row-title">#{t.tag}</span>
                        <span className="list-row-sub">
                          {formatCount(t.count)} {t.count === 1 ? 'post' : 'posts'}
                        </span>
                      </span>
                      <Icon name="chevronRight" size={18} className="text-ink3" />
                    </button>
                  ))
                )
              ) : null}

              {tab === 'places' ? (
                results.places.length === 0 ? (
                  <EmptyState icon="image" title="No places found" body="Try another city or venue." />
                ) : (
                  results.places.map((p) => (
                    <div key={p.name} className="list-row">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-surf text-ink2">
                        <Icon name="pin" size={20} />
                      </span>
                      <span className="list-row-text">
                        <span className="list-row-title">{p.name}</span>
                        <span className="list-row-sub">
                          {formatCount(p.count)} {p.count === 1 ? 'post' : 'posts'}
                        </span>
                      </span>
                    </div>
                  ))
                )
              ) : null}

              {tab === 'posts' ? (
                results.posts.length === 0 ? (
                  <EmptyState icon="image" title="No posts found" body="Try another keyword." />
                ) : (
                  <div className="grid-3">
                    {results.posts.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        className="grid-tile"
                        onClick={() => pickPost(p.id)}
                        aria-label={p.caption || 'Open post'}
                      >
                        <SmartImage
                          src={p.media[0]}
                          alt=""
                          style={{ filter: filterCss(p.filter) }}
                        />
                        {p.kind === 'reel' ? (
                          <span className="tile-glyph">
                            <Icon name="reels" size={15} />
                          </span>
                        ) : null}
                      </button>
                    ))}
                  </div>
                )
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function followerAdd(userId: string): number {
  const state = appStore.getState();
  let n = 0;
  for (const list of Object.values(state.follows)) if (list.includes(userId)) n += 1;
  return n;
}

