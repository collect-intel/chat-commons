'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Modal from './Modal';

type Annotation = {
  id: string;
  data: {
    type: 'heart' | 'issue';
    text?: string;
  };
  sessionId: string;
};

type AnnotationControlsProps = {
  messageId: string;
  annotations: Annotation[];
  onAnnotationChange: (annotations: Annotation[]) => void;
  currentSessionId?: string; // Should be fetched from session
};

const Spinner = () => (
    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
);


export default function AnnotationControls({
  messageId,
  annotations,
  onAnnotationChange,
  currentSessionId
}: AnnotationControlsProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [issueText, setIssueText] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [animationType, setAnimationType] = useState<null | 'heart' | 'issue'>(null);

  useEffect(() => {
    if (animationType) {
      const timer = setTimeout(() => setAnimationType(null), 500); // Animation duration
      return () => clearTimeout(timer);
    }
  }, [animationType]);

  const hasHeart = useMemo(() =>
    annotations.some(a => a.data.type === 'heart' && a.sessionId === currentSessionId)
  , [annotations, currentSessionId]);

  const issueAnnotation = useMemo(() =>
    annotations.find(a => a.data.type === 'issue' && a.sessionId === currentSessionId)
  , [annotations, currentSessionId]);

  const handleHeartClick = async () => {
    if (isUpdating) return;
    setIsUpdating(true);
    setAnimationType('heart');

    const previousAnnotations = annotations;
    const optimisticAnnotations: Annotation[] = hasHeart
      ? annotations.filter(a => !(a.data.type === 'heart' && a.sessionId === currentSessionId))
      : [...annotations, { id: 'temp-heart', data: { type: 'heart' as const }, sessionId: currentSessionId! }];

    onAnnotationChange(optimisticAnnotations);

    try {
      const response = await fetch(`/api/messages/${messageId}/annotations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'heart' }),
      });
      
      const data = await response.json();

      if (response.ok) {
        onAnnotationChange(data.annotations);
      } else {
        console.error('Failed to submit annotation, reverting.');
        onAnnotationChange(previousAnnotations);
      }
    } catch (error) {
      console.error('Error submitting annotation, reverting:', error);
      onAnnotationChange(previousAnnotations);
    } finally {
        setIsUpdating(false);
    }
  };


  const handleAnnotation = async (type: 'heart' | 'issue', text?: string) => {
    setIsUpdating(true);
    try {
      const response = await fetch(`/api/messages/${messageId}/annotations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, text }),
      });

      if (response.ok) {
        if (type === 'issue') setAnimationType('issue');
        const res = await response.json();
        if (res.annotations) {
          onAnnotationChange(res.annotations);
        }
      } else {
        console.error('Failed to submit annotation');
      }
    } catch (error) {
      console.error('Error submitting annotation:', error);
    } finally {
        setIsUpdating(false);
    }
  };

  const handleIssueClick = () => {
    setIssueText(issueAnnotation?.data.text || '');
    setIsModalOpen(true);
  };

  const handleModalSubmit = () => {
    handleAnnotation('issue', issueText);
    setIsModalOpen(false);
  };

  const handleModalDelete = () => {
    handleAnnotation('issue', ''); // Sending empty text will delete it
    setIsModalOpen(false);
  };

  return (
    <>
      <div className="flex items-center gap-2 text-gray-500">
        <button
          onClick={handleHeartClick}
          disabled={isUpdating}
          className={`relative p-1.5 rounded-full transition-all duration-200 ${
            hasHeart ? 'text-red-500 bg-red-100' : 'hover:bg-gray-200'
          } disabled:cursor-wait disabled:opacity-75`}
          aria-label="Heart reaction"
        >
          <div className={`${animationType === 'heart' ? 'animate-heart-beat' : ''}`}>
             <svg
                className="w-5 h-5"
                fill={hasHeart ? 'currentColor' : 'none'}
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4.318 6.318a4.5 4.5 0 016.364 0L12 7.636l1.318-1.318a4.5 4.5 0 016.364 6.364L12 20.364l-7.682-7.682a4.5 4.5 0 010-6.364z"
                />
              </svg>
          </div>
        </button>
        <button
          onClick={handleIssueClick}
          disabled={isUpdating}
          className={`relative p-1.5 rounded-full transition-all duration-200 ${
            issueAnnotation ? 'text-yellow-600 bg-yellow-100' : 'hover:bg-gray-200'
          } disabled:cursor-wait disabled:opacity-75`}
          aria-label="Issue reaction"
        >
          <div className={`${animationType === 'issue' ? 'animate-issue-highlight' : ''}`}>
            <svg
                className="w-5 h-5"
                fill={issueAnnotation ? 'currentColor' : 'none'}
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
            >
                <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
            </svg>
          </div>
        </button>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Report an Issue">
        <div className="space-y-4">
          <textarea
            value={issueText}
            onChange={(e) => setIssueText(e.target.value)}
            className="w-full h-32 p-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
            placeholder="Please describe the issue with the AI's response..."
          />
          <div className="flex justify-end gap-2">
             {issueAnnotation && (
                <button
                    onClick={handleModalDelete}
                    disabled={isUpdating}
                    className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 disabled:bg-red-300 flex items-center justify-center min-w-[110px]"
                >
                    {isUpdating ? <Spinner/> : 'Delete Issue'}
                </button>
            )}
            <button
              onClick={handleModalSubmit}
              disabled={isUpdating}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-blue-300 flex items-center justify-center min-w-[120px]"
            >
              {isUpdating ? <Spinner/> : (issueAnnotation ? 'Update Issue' : 'Submit Issue')}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
