"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import MessageImage from "./MessageImage";

interface Message {
  role: "user" | "ai";
  content: string;
  meta?: {
    imgUrl?: string;
    rawHtml?: string;
  };
}

export default function SubmitForm() {
  const [transcript, setTranscript] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [parseStatus, setParseStatus] = useState<string | null>(null);
  const router = useRouter();

  const isUrl = (text: string) => {
    const trimmed = text.trim();
    return trimmed.startsWith('http://') || trimmed.startsWith('https://');
  };

  const handleSubmit = async () => {
    const raw = transcript;
    const trimmed = raw.trim();
    if (!trimmed) {
      setError("Please paste a transcript or URL before submitting.");
      return;
    }
    setIsLoading(true);
    setError(null);
    setParseStatus(null);

    const body = isUrl(trimmed) ? { url: trimmed } : { transcript: raw };

    try {
      const response = await fetch("/api/conversations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || "Failed to submit transcript");
        return;
      }

      setMessages(data.messages);
      setParseStatus(data.parseStatus || null);

      if (data.conversationId) {
        router.push(`/conversation/${data.conversationId}`);
      }
    } catch (error) {
      setError("There was an error submitting the transcript. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-2xl">
      {error && (
        <div className="mb-3 rounded border border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200 p-2 text-sm">
          {error}
        </div>
      )}
      <textarea
        className="w-full h-64 p-4 border border-gray-300 dark:border-gray-700 rounded-md resize-y bg-white dark:bg-neutral-900 text-gray-900 dark:text-gray-100"
        placeholder="Paste a conversation transcript or a public ChatGPT share URL..."
        value={transcript}
        onChange={(e) => setTranscript(e.target.value)}
        disabled={isLoading}
      ></textarea>
      <button
        className="mt-4 w-full bg-blue-500 text-white py-2 px-4 rounded-md hover:bg-blue-600 transition-colors disabled:bg-gray-400"
        onClick={handleSubmit}
        disabled={isLoading}
      >
        {isLoading ? "Analyzing..." : "Analyze Conversation"}
      </button>

      {parseStatus && (
        <div className="mt-3 text-xs text-gray-600 dark:text-gray-400">
          {parseStatus === "ok" && "Parsed successfully."}
          {parseStatus === "llm_error" && "Parsing fell back due to model error; showing raw transcript as a single message."}
          {parseStatus === "no_turns" && "Couldn’t infer distinct turns; showing raw transcript as a single message."}
          {parseStatus === "url_error" && "Could not extract a conversation from the URL. Please check the URL or paste the transcript manually."}
        </div>
      )}

      {messages.length > 0 && (
        <div className="mt-8">
          <h2 className="text-2xl font-bold mb-4">Parsed Conversation</h2>
          <div className="space-y-4">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`p-4 rounded-md ${
                  message.role === "user"
                    ? "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-100"
                    : "bg-gray-100 text-gray-900 dark:bg-neutral-800 dark:text-gray-100"
                }`}
              >
                <span className="font-bold capitalize">{message.role}: </span>
                {message.content ? (
                  <div className="whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: message.content }} />
                ) : message.meta?.imgUrl ? (
                  <MessageImage src={message.meta.imgUrl} />
                ) : message.meta?.rawHtml ? (
                  <div className="opacity-50" dangerouslySetInnerHTML={{ __html: message.meta.rawHtml }} />
                ) : (
                  <p className="text-sm italic text-gray-600 dark:text-gray-400">[Empty message]</p>
                )}
                {message.content && message.meta?.imgUrl && <MessageImage src={message.meta.imgUrl} />}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
