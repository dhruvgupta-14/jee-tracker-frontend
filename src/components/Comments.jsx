import { useState } from 'react';
import { Send, Trash2 } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';
import { deleteComment, postComment, useApiMutation, useComments } from '../lib/queries.js';
import { timeAgo } from '../lib/dates.js';
import { Card, ErrorBox } from './ui.jsx';

export function CommentItem({ c, canDelete, onDelete }) {
  return (
    <div className="rounded-xl bg-surface-2 px-3 py-2.5">
      <div className="mb-1 flex items-center justify-between gap-2 text-xs text-ink-2">
        <span>
          <span className="font-medium text-ink">{c.authorName}</span>
          {c.authorRole === 'viewer' ? ' · Mentor' : ' · Student'} · {timeAgo(c.createdAt)}
        </span>
        {canDelete && (
          <button onClick={onDelete} className="text-ink-2 hover:text-ink" aria-label="Delete comment">
            <Trash2 size={14} />
          </button>
        )}
      </div>
      <p className="whitespace-pre-wrap text-sm leading-relaxed">{c.text}</p>
    </div>
  );
}

export default function Comments({ targetType, targetId, title = 'Comments' }) {
  const { user } = useAuth();
  const { data, error, refetch } = useComments(targetType, targetId);
  const [text, setText] = useState('');
  const post = useApiMutation(postComment, { onSuccess: () => setText('') });
  const del = useApiMutation(deleteComment);

  return (
    <Card title={title} subtitle="Both of you can write here.">
      {error && <ErrorBox error={error} onRetry={refetch} />}
      {data?.length > 0 && (
        <ul className="mb-3 space-y-2">
          {data.map((c) => (
            <li key={c.id}>
              <CommentItem c={c} canDelete={c.authorId === user?.id} onDelete={() => del.mutate(c.id)} />
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) post.mutate({ targetType, targetId, text: text.trim() });
        }}
      >
        <textarea
          className="field min-h-11 flex-1 text-sm"
          rows={1}
          placeholder="Write a comment…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button
          type="submit"
          disabled={!text.trim() || post.isPending}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ink text-page disabled:opacity-40"
          aria-label="Send"
        >
          <Send size={17} />
        </button>
      </form>
      {post.error && <p className="mt-2 text-xs text-[#f07a7b]">{post.error.message}</p>}
    </Card>
  );
}
