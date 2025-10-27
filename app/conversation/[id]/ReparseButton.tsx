'use client';

import { useState, useTransition } from 'react';
import { reparseConversation } from './actions';

export default function ReparseButton({ conversationId }: { conversationId: string }) {
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<{ success?: boolean; message?: string; error?: string, messageCount?: number } | null>(null);

  const handleClick = () => {
    startTransition(async () => {
      const response = await reparseConversation(conversationId);
      if (response.success) {
        setResult({ success: true, message: `Successfully re-parsed ${response.messageCount} messages. The page will now refresh.`, messageCount: response.messageCount });
         setTimeout(() => window.location.reload(), 1500);
      } else {
        setResult({ success: false, error: response.error });
      }
    });
  };

  return (
    <div className="mt-4">
      <button
        onClick={handleClick}
        disabled={isPending}
        className="px-3 py-2 text-sm font-medium rounded border"
        style={{
          backgroundColor: 'var(--surface)',
          borderColor: 'var(--border)',
          color: 'var(--text-primary)',
          cursor: isPending ? 'wait' : 'pointer'
        }}
      >
        {isPending ? 'Reparsing...' : 'Reparse Conversation'}
      </button>
      {result && (
        <p className="mt-2 text-xs" style={{ color: result.success ? 'var(--accent-success)' : 'var(--accent-danger)' }}>
          {result.message || result.error}
        </p>
      )}
    </div>
  );
}
