import { appStore, useApp } from '../store/useApp';
import { formatCount, timeAgo } from '../lib/format';
import { hapticLight } from '../lib/haptics';
import type { ID } from '../lib/types';
import { Avatar } from './ui';
import { Icon } from './Icon';
import { openUser } from '../nav/nav';
import { toast } from '../store/uiStore';
import { cn } from '../lib/cn';

export function CommentRow({
  commentId,
  canDelete = false,
  showAvatar = true,
}: {
  commentId: ID;
  canDelete?: boolean;
  showAvatar?: boolean;
}) {
  const comment = useApp((s) => s.comments[commentId]);
  const author = useApp((s) => (comment ? s.users[comment.userId] : undefined));
  const me = useApp((s) => s.currentUserId);
  const liked = useApp((s) => Boolean(s.currentUserId && s.currentUserId === me && comment?.likes.includes(me)));
  const likeTotal = comment ? comment.likes.length : 0;
  if (!comment || !author) return null;

  const onLike = () => {
    appStore.getState().toggleCommentLike(commentId);
    hapticLight();
  };
  const onDelete = () => {
    appStore.getState().deleteComment(commentId);
    toast('Comment deleted');
  };

  return (
    <div className="flex items-start gap-2 py-1.5">
      {showAvatar ? (
        <button
          type="button"
          aria-label={`Open ${author.username}'s profile`}
          onClick={() => openUser(author.id)}
          className="mt-0.5 shrink-0"
        >
          <Avatar user={author} size={30} />
        </button>
      ) : null}
      <div className="min-w-0 flex-1">
        <div className="text-[14px] leading-[1.38] break-words">
          <button
            type="button"
            className="username mr-1.5"
            onClick={() => openUser(author.id)}
          >
            {author.username}
          </button>
          <span>{comment.text}</span>
        </div>
        <div className="mt-0.5 flex items-center gap-3 text-[12px] text-ink2">
          <span>{timeAgo(comment.createdAt)}</span>
          {likeTotal > 0 ? (
            <span className="font-medium">
              {formatCount(likeTotal)} {likeTotal === 1 ? 'like' : 'likes'}
            </span>
          ) : null}
          {canDelete ? (
            <button type="button" className="text-ink3 font-medium" onClick={onDelete}>
              Delete
            </button>
          ) : null}
        </div>
      </div>
      <button
        type="button"
        aria-label={liked ? 'Unlike comment' : 'Like comment'}
        aria-pressed={liked}
        onClick={onLike}
        className={cn('action-btn', liked && 'liked')}
        style={{ width: 34, height: 34 }}
      >
        <Icon name={liked ? 'heartFill' : 'heart'} size={16} />
      </button>
    </div>
  );
}
