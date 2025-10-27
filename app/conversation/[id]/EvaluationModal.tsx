'use client';

import { useState, useEffect } from 'react';
import Modal from '@/app/components/Modal';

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

type EvaluationModalProps = {
  isOpen: boolean;
  onClose: () => void;
  conversationId: string;
  annotations: Annotation[];
  onSubmit: () => Promise<void>;
  isSubmitting: boolean;
  error: string | null;
  runStatus: WevalRunStatus | null;
  runId: string | null;
  pollCount: number;
};

export default function EvaluationModal({
  isOpen,
  onClose,
  conversationId,
  annotations,
  onSubmit,
  isSubmitting,
  error,
  runStatus,
  runId,
  pollCount,
}: EvaluationModalProps) {
  const [modalState, setModalState] = useState<'confirm' | 'polling'>('confirm');

  useEffect(() => {
    if (runId && runStatus) {
      setModalState('polling');
    } else {
      setModalState('confirm');
    }
  }, [runId, runStatus]);

  const handleSubmit = async () => {
    await onSubmit();
    if (!error) {
      setModalState('polling');
    }
  };

  const getStatusMessage = () => {
    if (!runStatus) return 'Initializing evaluation...';
    
    switch (runStatus.status) {
      case 'pending':
        return 'Evaluation queued and waiting to start';
      case 'running':
        return 'Processing your feedback and generating criteria';
      case 'completed':
        return 'Evaluation completed successfully';
      case 'failed':
        return 'Evaluation failed to complete';
      default:
        return runStatus.message || 'Processing evaluation...';
    }
  };

  const getProgressPercentage = () => {
    if (!runStatus) return Math.min(pollCount * 5, 20);
    
    switch (runStatus.status) {
      case 'pending':
        return 25;
      case 'running':
        return Math.min(50 + (pollCount * 10), 90);
      case 'completed':
        return 100;
      case 'failed':
        return 100;
      default:
        return Math.min(pollCount * 10, 90);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="">
      <div className="p-6">
        {modalState === 'confirm' && (
          <div className="space-y-6">
            {/* Header */}
            <div className="text-center">
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">
                Create Evaluation
              </h2>
              <p className="text-gray-600">
                Transform your feedback into AI evaluation criteria
              </p>
            </div>

            {/* Error Display */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <h3 className="font-medium text-red-800 mb-1">Error</h3>
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            {/* Process Explanation */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="font-medium text-blue-900 mb-2">How it works</h3>
              <p className="text-sm text-blue-800">
                We'll analyze your {annotations.length} piece{annotations.length !== 1 ? 's' : ''} of feedback 
                and create evaluation criteria that can test other AI models on similar tasks.
              </p>
            </div>

            {/* Feedback Summary */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-medium text-gray-900">Your Feedback</h3>
                <span className="bg-gray-100 text-gray-600 text-sm px-3 py-1 rounded-full">
                  {annotations.length} interaction{annotations.length !== 1 ? 's' : ''}
                </span>
              </div>
              
              <div className="space-y-3 max-h-80 overflow-y-auto border rounded-lg">
                {annotations.map((annotation, index) => (
                  <div key={index} className="border-b border-gray-100 last:border-b-0 p-4">
                    <div className="flex items-start justify-between mb-3">
                      <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                        Your Prompt
                      </span>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        annotation.reaction === 'like' 
                          ? 'bg-green-100 text-green-700' 
                          : 'bg-red-100 text-red-700'
                      }`}>
                        {annotation.reaction === 'like' ? 'Liked' : 'Disliked'}
                      </span>
                    </div>
                    <p className="text-sm text-gray-900 mb-3 leading-relaxed">
                      "{annotation.userPrompt}"
                    </p>
                    
                    <div className="mb-2">
                      <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                        AI Response
                      </span>
                    </div>
                    <p className="text-sm text-gray-700 leading-relaxed">
                      "{annotation.aiResponse.length > 300 
                        ? annotation.aiResponse.substring(0, 300) + '...' 
                        : annotation.aiResponse}"
                    </p>

                    {annotation.comment && (
                      <>
                        <div className="mt-4 mb-2">
                          <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                            Your Comment
                          </span>
                        </div>
                        <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded-md border border-gray-200">
                          "{annotation.comment}"
                        </p>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4 border-t border-gray-200">
              <button 
                onClick={onClose}
                className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleSubmit} 
                disabled={isSubmitting}
                className="flex-1 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isSubmitting ? 'Creating...' : 'Create Evaluation'}
              </button>
            </div>
          </div>
        )}

        {modalState === 'polling' && (
          <div className="space-y-6">
            {/* Header */}
            <div className="text-center">
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">
                {runStatus?.status === 'completed' ? 'Evaluation Complete' : 'Processing Evaluation'}
              </h2>
              <p className="text-gray-600">
                {runStatus?.status === 'completed' 
                  ? 'Your evaluation has been successfully created' 
                  : 'Please wait while we process your feedback'}
              </p>
            </div>

            {/* Progress Section */}
            <div className="space-y-4">
              <div className="text-center">
                <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full mb-4 ${
                  runStatus?.status === 'completed' 
                    ? 'bg-green-100' 
                    : runStatus?.status === 'failed' 
                    ? 'bg-red-100' 
                    : 'bg-blue-100'
                }`}>
                  {runStatus?.status === 'completed' ? (
                    <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : runStatus?.status === 'failed' ? (
                    <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  ) : (
                    <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
                  )}
                </div>
                
                <h3 className={`text-lg font-medium mb-2 ${
                  runStatus?.status === 'completed' 
                    ? 'text-green-900' 
                    : runStatus?.status === 'failed' 
                    ? 'text-red-900' 
                    : 'text-blue-900'
                }`}>
                  {runStatus?.status === 'completed' 
                    ? 'Success!' 
                    : runStatus?.status === 'failed' 
                    ? 'Failed' 
                    : 'In Progress'}
                </h3>
                
                <p className="text-sm text-gray-600 mb-4">
                  {getStatusMessage()}
                </p>
              </div>

              {/* Progress Bar */}
              {runStatus?.status !== 'completed' && runStatus?.status !== 'failed' && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm text-gray-500">
                    <span>Progress</span>
                    <span>{getProgressPercentage()}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full transition-all duration-1000 ease-out"
                      style={{ width: `${getProgressPercentage()}%` }}
                    ></div>
                  </div>
                  <p className="text-xs text-gray-400 text-center">
                    {pollCount * 3} seconds elapsed
                  </p>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex justify-center pt-4 border-t border-gray-200">
              {runStatus?.status === 'completed' && runStatus.payload?.resultUrl ? (
                <a 
                  href={runStatus.payload.resultUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-colors"
                >
                  View Results on Weval
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                </a>
              ) : runStatus?.status === 'failed' ? (
                <button 
                  onClick={onClose}
                  className="px-6 py-3 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
                >
                  Close
                </button>
              ) : (
                <button 
                  onClick={onClose}
                  className="px-6 py-3 text-sm font-medium text-gray-500 bg-gray-100 rounded-lg hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-colors"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
