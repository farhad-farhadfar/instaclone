import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { ID } from '../lib/types';
import { appStore, useApp } from '../store/useApp';
import { useUi } from '../store/uiStore';
import { useNav } from '../nav/nav';
import { PostCard } from '../components/PostCard';
import { Icon } from '../components/Icon';
import { Avatar, EmptyState, ScreenHeader } from '../components/ui';
import { hapticLight } from '../lib/haptics';

export function PostScreen({ postId }: { postId: ID }) {
  const post = useApp((s) => s.posts[postId]);
  const me = useApp((s) => (s.currentUserId ? s.users[s.currentUserId] : undefined));
  const commentCount = useApp((s) => (s.commentsByPost[postId] ?? []).length);
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Keep the newest comment in view as the list grows.
    if (commentCount === 0) return;
    requestAnimationFrame(() => {
      document.querySelector('[data-post-detail]')?.scrollTo({ top: 999999 });
    });
  }, [commentCount]);

  if (!post) {
    return (
      <div className="screen">
        <ScreenHeader title="Post" onBack={() => useNav.getState().pop()} />
        <div className="scroll-area">
          <EmptyState
            icon="image"
            title="This post is no longer available"
            body="It may have been deleted. Head back to see what else is new."
            action={
              <button type="button" className="btn btn-primary" onClick={() => useNav.getState().pop()}>
                Go back
              </button>
            }
          />
        </div>
      </div>
    );
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const id = appStore.getState().addComment(postId, text);
    if (!id) return;
    setText('');
    hapticLight();
    useUi.getState().showToast('Comment posted');
    inputRef.current?.focus();
  };

  return (
    <div className="screen">
      <ScreenHeader
        title={post.kind === 'reel' ? 'Reel' : 'Post'}
        onBack={() => useNav.getState().pop()}
      />
      <div className="scroll-area" data-post-detail>
        <PostCard postId={postId} detail />
        <div className="h-6" />
      </div>
      <form className="chat-bar" onSubmit={submit}>
        {me ? <Avatar user={me} size={32} /> : null}
        <input
          ref={inputRef}
          className="chat-input"
          style={{ minHeight: 42, paddingTop: 10, paddingBottom: 10 }}
          placeholder="Add a comment…"
          aria-label="Add a comment"
          value={text}
          maxLength={500}
          onChange={(e) => setText(e.target.value)}
        />
        <button
          type="submit"
          className="btn-link px-2 py-2"
          disabled={!text.trim()}
          style={{ opacity: text.trim() ? 1 : 0.4 }}
          aria-label="Post comment"
        >
          <Icon name="send" size={22} />
        </button>
      </form>
    </div>
  );
}
