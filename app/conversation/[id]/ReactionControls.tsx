"use client";

import { useEffect, useMemo, useState } from "react";

export default function ReactionControls({
  messageId,
  initialLikes,
  initialDislikes,
  initialReaction,
}: {
  messageId: string;
  initialLikes: number;
  initialDislikes: number;
  initialReaction?: "like" | "dislike";
}) {
  const storageKey = useMemo(() => `reaction:${messageId}`, [messageId]);
  const [likes, setLikes] = useState(initialLikes);
  const [dislikes, setDislikes] = useState(initialDislikes);
  const [reaction, setReaction] = useState<"like" | "dislike" | undefined>(
    initialReaction
  );
  const [isBusy, setIsBusy] = useState(false);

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
    <div className="flex items-center gap-3 py-2">
      <button
        disabled={isBusy}
        onClick={onLike}
        className={`px-3 py-1 rounded border ${
          reaction === "like"
            ? "bg-green-600 text-white border-green-700"
            : "border-gray-300 hover:bg-gray-100"
        }`}
      >
        ▲ {likes}
      </button>
      <button
        disabled={isBusy}
        onClick={onDislike}
        className={`px-3 py-1 rounded border ${
          reaction === "dislike"
            ? "bg-red-600 text-white border-red-700"
            : "border-gray-300 hover:bg-gray-100"
        }`}
      >
        ▼ {dislikes}
      </button>
    </div>
  );
}
