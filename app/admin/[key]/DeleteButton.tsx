'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

export default function DeleteButton({
  conversationId,
  adminKey,
}: {
  conversationId: string;
  adminKey: string;
}) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to permanently delete this conversation and all its data?')) {
      return;
    }

    setIsDeleting(true);
    setError(null);

    try {
      const response = await fetch(`/api/admin/conversations/${conversationId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${adminKey}`,
        },
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete');
      }
      
      // Refresh the page to show the updated list
      startTransition(() => {
        router.refresh();
      });

    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('An unknown error occurred');
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const isLoading = isDeleting || isPending;

  return (
    <>
      <button
        onClick={handleDelete}
        disabled={isLoading}
        className="text-red-600 dark:text-red-500 hover:text-red-900 dark:hover:text-red-300 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isLoading ? 'Deleting...' : 'Delete'}
      </button>
      {error && <p className="text-xs text-red-500 mt-1 text-right">{error}</p>}
    </>
  );
}
