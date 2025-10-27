"use client";

import { useEffect, useMemo, useState } from "react";
import CommentBox, { CommentItem } from "./CommentBox";

export default function ReactionControls({
  messageId,
  initialLikes,
  initialDislikes,
  initialReaction,
  initialComments,
}: {
  messageId: string;
  initialLikes: number;
  initialDislikes: number;
  initialReaction?: "like" | "dislike";
  initialComments: CommentItem[];
}) {
  const storageKey = useMemo(() => `reaction:${messageId}`, [messageId]);
  const [likes, setLikes] = useState(initialLikes);
  const [dislikes, setDislikes] = useState(initialDislikes);
  const [reaction, setReaction] = useState<"like" | "dislike" | undefined>(
    initialReaction
  );
  const [isBusy, setIsBusy] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  
  const totalFeedback = likes + dislikes + initialComments.length;

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.reaction === "like" || parsed?.reaction === "dislike") {
          setReaction(parsed.reaction);
        }
      }
    } catch {}
  }, [storageKey]);

  useEffect(() => {
    try {
      if (reaction) {
        localStorage.setItem(storageKey, JSON.stringify({ reaction }));
      } else {
        localStorage.removeItem(storageKey);
      }
    } catch {}
  }, [reaction, storageKey]);

  const submit = async (newReaction: "like" | "dislike" | undefined) => {
    setIsBusy(true);
    try {
      const res = await fetch(`/api/messages/${messageId}`, {
        method: newReaction ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: newReaction ? JSON.stringify({ value: newReaction }) : undefined,
      });
      if (!res.ok) throw new Error("Failed to update reaction");
      const data = await res.json();
      setLikes(data.likes);
      setDislikes(data.dislikes);
      setReaction(data.userReaction);
    } catch (e) {
      console.error(e);
    } finally {
      setIsBusy(false);
    }
  };

  const onLike = () => {
    if (reaction === "like") submit(undefined);
    else submit("like");
  };
  const onDislike = () => {
    if (reaction === "dislike") submit(undefined);
    else submit("dislike");
  };

  return (
    <div className="mt-4 pt-4" style={{ borderTop: '1px solid var(--border-subtle)' }}>
      {/* Feedback action bar */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2" aria-busy={isBusy} aria-live="polite">
          {/* Like button */}
          <button
            disabled={isBusy}
            aria-disabled={isBusy}
            onClick={onLike}
            className={`
              group relative px-3 py-1.5 rounded-full border transition-all duration-200 flex items-center gap-1.5 text-xs font-medium
              ${reaction === "like" 
                ? "text-white shadow-sm" 
                : "hover:scale-105 active:scale-95"
              }
              ${isBusy ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}
            `}
            style={{
              backgroundColor: reaction === "like" ? 'var(--accent-success)' : 'var(--surface-elevated)',
              borderColor: reaction === "like" ? 'var(--accent-success)' : 'var(--border-subtle)',
              color: reaction === "like" ? 'white' : 'var(--text-muted)',
            }}
            title={isBusy ? "Updating…" : "Like this message"}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="transition-transform group-hover:scale-110">
              <path d="M7.493 18.75c-.425 0-.82-.236-.975-.632A7.48 7.48 0 016 15.375c0-1.75.599-3.358 1.602-4.634.151-.192.373-.309.6-.397.473-.183.89-.514 1.212-.924a9.042 9.042 0 012.861-2.4c.723-.384 1.35-.956 1.653-1.715a4.498 4.498 0 00.322-1.672V3a.75.75 0 01.75-.75 2.25 2.25 0 012.25 2.25c0 1.152-.26 2.243-.723 3.218-.266.558-.107 1.282.725 1.282h3.126c1.026 0 1.945.694 2.054 1.715.045.422.068.85.068 1.285a11.95 11.95 0 01-2.649 7.521c-.388.482-.987.729-1.605.729H14.23c-.483 0-.964-.078-1.423-.23l-3.114-1.04a4.501 4.501 0 00-1.423-.23h-.777zM2.331 10.977a11.969 11.969 0 00-.831 4.398 12 12 0 00.52 3.507c.26.85 1.084 1.368 1.973 1.368H4.9c.445 0 .72-.498.523-.898a8.963 8.963 0 01-.924-3.977c0-1.708.476-3.305 1.302-4.666.245-.403-.028-.959-.5-.959H4.25c-.832 0-1.612.453-1.918 1.227z"/>
            </svg>
            <span>{likes}</span>
          </button>
          
          {/* Dislike button */}
          <button
            disabled={isBusy}
            aria-disabled={isBusy}
            onClick={onDislike}
            className={`
              group relative px-3 py-1.5 rounded-full border transition-all duration-200 flex items-center gap-1.5 text-xs font-medium
              ${reaction === "dislike" 
                ? "text-white shadow-sm" 
                : "hover:scale-105 active:scale-95"
              }
              ${isBusy ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}
            `}
            style={{
              backgroundColor: reaction === "dislike" ? 'var(--accent-danger)' : 'var(--surface-elevated)',
              borderColor: reaction === "dislike" ? 'var(--accent-danger)' : 'var(--border-subtle)',
              color: reaction === "dislike" ? 'white' : 'var(--text-muted)',
            }}
            title={isBusy ? "Updating…" : "Dislike this message"}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="transition-transform group-hover:scale-110 rotate-180">
              <path d="M7.493 18.75c-.425 0-.82-.236-.975-.632A7.48 7.48 0 016 15.375c0-1.75.599-3.358 1.602-4.634.151-.192.373-.309.6-.397.473-.183.89-.514 1.212-.924a9.042 9.042 0 012.861-2.4c.723-.384 1.35-.956 1.653-1.715a4.498 4.498 0 00.322-1.672V3a.75.75 0 01.75-.75 2.25 2.25 0 012.25 2.25c0 1.152-.26 2.243-.723 3.218-.266.558-.107 1.282.725 1.282h3.126c1.026 0 1.945.694 2.054 1.715.045.422.068.85.068 1.285a11.95 11.95 0 01-2.649 7.521c-.388.482-.987.729-1.605.729H14.23c-.483 0-.964-.078-1.423-.23l-3.114-1.04a4.501 4.501 0 00-1.423-.23h-.777zM2.331 10.977a11.969 11.969 0 00-.831 4.398 12 12 0 00.52 3.507c.26.85 1.084 1.368 1.973 1.368H4.9c.445 0 .72-.498.523-.898a8.963 8.963 0 01-.924-3.977c0-1.708.476-3.305 1.302-4.666.245-.403-.028-.959-.5-.959H4.25c-.832 0-1.612.453-1.918 1.227z"/>
            </svg>
            <span>{dislikes}</span>
          </button>
        </div>

        {/* Show feedback toggle button - always visible */}
        <button
          onClick={() => setShowFeedback(!showFeedback)}
          className="px-3 py-1.5 rounded-full border text-xs font-medium transition-all duration-200 hover:scale-105 active:scale-95 flex items-center gap-1.5"
          style={{
            backgroundColor: showFeedback ? 'var(--accent-primary)' : 'var(--surface-elevated)',
            borderColor: showFeedback ? 'var(--accent-primary)' : 'var(--border-subtle)',
            color: showFeedback ? 'white' : 'var(--text-muted)',
          }}
        >
          <svg 
            width="14" 
            height="14" 
            viewBox="0 0 24 24" 
            fill="none" 
            stroke="currentColor" 
            strokeWidth="2" 
            className={`transition-transform ${showFeedback ? 'rotate-180' : ''}`}
          >
            <path d="M6 9l6 6 6-6"/>
          </svg>
          <span>
            {showFeedback ? 'Hide' : 'Show'} Feedback
            {totalFeedback > 0 && ` (${totalFeedback})`}
          </span>
        </button>
      </div>

      {/* Collapsible feedback section */}
      {showFeedback && (
        <div 
          className="mt-4 p-4 rounded-lg border animate-in slide-in-from-top-2 duration-200"
          style={{
            backgroundColor: 'var(--surface-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <CommentBox messageId={messageId} initialComments={initialComments} />
        </div>
      )}
    </div>
  );
}
