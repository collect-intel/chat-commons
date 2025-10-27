'use client';

import { useState, useEffect } from 'react';
import EvaluationModal from './EvaluationModal';

type CreateEvalButtonProps = {
  conversationId: string;
};

type Annotation = {
  userPrompt: string;
  aiResponse: string;
  reaction: 'like' | 'dislike';
  comment?: string | null;
};

type WevalRunStatus = {
  status: string;
  message?: string;
  payload?: any;
  error?: string;
};

export default function CreateEvalButton({ conversationId }: CreateEvalButtonProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [runId, setRunId] = useState<string | null>(null);
  const [runStatus, setRunStatus] = useState<WevalRunStatus | null>(null);
  const [pollCount, setPollCount] = useState(0);

  useEffect(() => {
    if (!runId || !runStatus) return;

    setPollCount(0);
    const interval = setInterval(async () => {
      setPollCount(prev => prev + 1);
      try {
        const res = await fetch(`/api/weval/status/${runId}`);
        if (!res.ok) {
            console.error('Failed to fetch run status');
            return;
        }
        const data: WevalRunStatus = await res.json();

        if (data.error) {
            setError(data.message || 'An error occurred while polling for status.');
            clearInterval(interval);
            return;
        }

        setRunStatus(data);
        if (['completed', 'failed'].includes(data.status)) {
          clearInterval(interval);
        }
      } catch (err) {
        console.error('Error polling for status:', err);
        setError('Could not retrieve status updates.');
        clearInterval(interval);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [runId, runStatus]);

  const handleOpen = async () => {
    setIsLoading(true);
    setError(null);
    try {
      console.log('Fetching annotations for conversation:', conversationId);
      const res = await fetch(`/api/conversations/${conversationId}/annotations`);
      console.log('Response status:', res.status);
      
      if (!res.ok) {
        const err = await res.json();
        console.log('Error response:', err);
        throw new Error(err.error || 'Failed to fetch annotations.');
      }
      
      const data = await res.json();
      console.log('Annotations data:', data);
      
      if (data.length === 0) {
        throw new Error('You have not provided any feedback (likes/dislikes) for this conversation yet.');
      }
      
      setAnnotations(data);
      setIsModalOpen(true);
      console.log('Modal should be open now, isModalOpen set to true');
    } catch (err: any) {
      console.error('Error in handleOpen:', err);
      setError(err.message);
      setIsModalOpen(true); // Show modal even with error to display the error message
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setError(null);
    try {
        const res = await fetch('/api/weval/run', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ conversationId }),
        });

        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Failed to start evaluation run.');
        }
        const data = await res.json();
        setRunId(data.runId);
        setRunStatus({ status: 'pending' });
    } catch (err: any) {
        setError(err.message);
    } finally {
        setIsSubmitting(false);
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setError(null);
    setAnnotations([]);
    setRunId(null);
    setRunStatus(null);
    setPollCount(0);
  };

  return (
    <>
      <button
        onClick={handleOpen}
        disabled={isLoading}
        className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {isLoading ? 'Loading...' : 'Create Weval Evaluation'}
      </button>

      <EvaluationModal
        isOpen={isModalOpen}
        onClose={closeModal}
        conversationId={conversationId}
        annotations={annotations}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        error={error}
        runStatus={runStatus}
        runId={runId}
        pollCount={pollCount}
      />
    </>
  );
}
