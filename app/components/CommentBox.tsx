"use client";

import { useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export interface CommentItem {
  id: string;
  text: string;
  sessionId: string;
  createdAt?: string;
}

export default function CommentBox({
  messageId,
  initialComments,
}: {
  messageId: string;
  initialComments: CommentItem[];
}) {
  const [comments, setComments] = useState<CommentItem[]>(initialComments);
  const [text, setText] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const storageKey = useMemo(() => `comment-draft:${messageId}`, [messageId]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setText(saved);
    } catch {}
  }, [storageKey]);

  useEffect(() => {
    try {
      if (text) localStorage.setItem(storageKey, text);
      else localStorage.removeItem(storageKey);
    } catch {}
  }, [text, storageKey]);

  const submit = async () => {
    if (!text.trim()) return;
    setIsBusy(true);
    try {
      const res = await fetch(`/api/messages/${messageId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) throw new Error("Failed to post comment");
      const data = await res.json();
      setComments([
        { id: data.id, text, sessionId: "me", createdAt: new Date().toISOString() },
        ...comments,
      ]);
      setText("");
    } catch (e) {
      console.error(e);
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div 
      className="rounded-lg border transition-all duration-200"
      style={{
        backgroundColor: 'var(--surface-elevated)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="p-3">
        <textarea
          className="w-full min-h-20 p-3 rounded-md border transition-all duration-200 resize-none focus:outline-none focus:ring-1 focus:ring-offset-1"
          style={{
            backgroundColor: 'var(--surface)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
            focusRingColor: 'var(--accent-primary)',
          } as React.CSSProperties}
          placeholder="Write a thoughtful comment… (Markdown supported)"
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={isBusy}
          onFocus={(e) => {
            e.target.style.borderColor = 'var(--accent-primary)';
            e.target.style.boxShadow = `0 0 0 2px color-mix(in srgb, var(--accent-primary) 8%, transparent)`;
          }}
          onBlur={(e) => {
            e.target.style.borderColor = 'var(--border-subtle)';
            e.target.style.boxShadow = 'none';
          }}
        />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mt-2 gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              className="px-3 py-1.5 rounded-lg border text-sm font-medium transition-all duration-200 hover:scale-105"
              style={{
                backgroundColor: showPreview ? 'var(--accent-primary)' : 'var(--surface-elevated)',
                borderColor: showPreview ? 'var(--accent-primary)' : 'var(--border)',
                color: showPreview ? 'white' : 'var(--text-secondary)',
              }}
            >
              {showPreview ? "Hide preview" : "Preview"}
            </button>
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Supports **bold**, *italic*, [links](url), and lists
            </span>
          </div>
          <button
            type="button"
            onClick={submit}
            disabled={isBusy || !text.trim()}
            className="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
            style={{
              backgroundColor: (isBusy || !text.trim()) ? 'var(--text-muted)' : 'var(--accent-primary)',
              color: 'white',
            }}
          >
            {isBusy ? (
              <span className="flex items-center gap-2">
                <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Posting…
              </span>
            ) : (
              "Post Comment"
            )}
          </button>
        </div>
      </div>
      
      {showPreview && (
        <div 
          className="px-4 py-3 border-t"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--surface-elevated)',
          }}
        >
          <div className="text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
            Preview:
          </div>
          <div 
            className="prose prose-sm max-w-none"
            style={{ color: 'var(--text-primary)' }}
          >
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {text || "_Nothing to preview…_"}
            </ReactMarkdown>
          </div>
        </div>
      )}
      
      {comments.length > 0 && (
        <div className="border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="p-3">
            <div className="text-sm font-medium mb-3" style={{ color: 'var(--text-secondary)' }}>
              {comments.length} {comments.length === 1 ? 'Comment' : 'Comments'}
            </div>
            <ul className="space-y-4">
              {comments.map((c) => (
                <li 
                  key={c.id} 
                  className="p-4 rounded-lg border"
                  style={{
                    backgroundColor: 'var(--surface-elevated)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="flex items-start gap-3">
                    <div 
                      className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold text-white"
                      style={{ backgroundColor: 'var(--accent-primary)' }}
                    >
                      {c.sessionId === 'me' ? 'You' : 'U'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div 
                        className="prose prose-sm max-w-none"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{c.text}</ReactMarkdown>
                      </div>
                      {c.createdAt && (
                        <div className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
                          {new Date(c.createdAt).toLocaleString()}
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
