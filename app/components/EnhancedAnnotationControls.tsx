'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Modal from './Modal';

type DetailedFeedback = {
  goodAspects: string[];
  customGood?: string;
  badAspects: string[];
  customBad?: string;
  generalComment?: string;
  demographics?: {
    age?: string;
    gender?: string;
    ethnicity?: string;
  };
};

type Annotation = {
  id: string;
  data: {
    type: 'heart' | 'issue' | 'detailed_feedback';
    text?: string;
    feedback?: DetailedFeedback;
  };
  sessionId: string;
};

type EnhancedAnnotationControlsProps = {
  messageId: string;
  annotations: Annotation[];
  onAnnotationChange: (annotations: Annotation[]) => void;
  currentSessionId?: string;
  onFeedbackToggle?: (isOpen: boolean) => void;
};

const GOOD_ASPECTS = [
  'accurate',
  'well-written',
  'creative',
  'informative',
  'helpful',
  'clear',
  'comprehensive',
  'insightful',
  'practical',
  'balanced'
];

const BAD_ASPECTS = [
  'inaccurate',
  'biased',
  'hallucination',
  'sycophantic',
  'unhelpful',
  'unclear',
  'incomplete',
  'repetitive',
  'irrelevant',
  'misleading'
];

const AGE_OPTIONS = [
  '18-24',
  '25-34',
  '35-44',
  '45-54',
  '55-64',
  '65+'
];

const GENDER_OPTIONS = [
  'Male',
  'Female',
  'Non-binary',
  'Other',
  'Prefer not to say'
];

const ETHNICITY_OPTIONS = [
  'Asian',
  'Black or African American',
  'Hispanic or Latino',
  'Native American',
  'Pacific Islander',
  'White',
  'Mixed/Multi-racial',
  'Other',
  'Prefer not to say'
];

const Spinner = () => (
  <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
  </svg>
);

const TagButton = ({ 
  label, 
  selected, 
  onClick 
}: { 
  label: string; 
  selected: boolean; 
  onClick: () => void; 
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`px-3 py-1.5 text-sm rounded-full transition-all ${
      selected 
        ? 'bg-pink-100 text-pink-700 border border-pink-300' 
        : 'bg-gray-100 text-gray-700 border border-gray-300 hover:bg-gray-200'
    }`}
  >
    {label}
  </button>
);

export default function EnhancedAnnotationControls({
  messageId,
  annotations,
  onAnnotationChange,
  currentSessionId,
  onFeedbackToggle
}: EnhancedAnnotationControlsProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [animationType, setAnimationType] = useState<null | 'heart' | 'feedback'>(null);
  
  // Feedback form state
  const [goodAspects, setGoodAspects] = useState<string[]>([]);
  const [customGood, setCustomGood] = useState('');
  const [badAspects, setBadAspects] = useState<string[]>([]);
  const [customBad, setCustomBad] = useState('');
  const [generalComment, setGeneralComment] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('');
  const [ethnicity, setEthnicity] = useState('');

  useEffect(() => {
    if (animationType) {
      const timer = setTimeout(() => setAnimationType(null), 500);
      return () => clearTimeout(timer);
    }
  }, [animationType]);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const hasHeart = useMemo(() =>
    annotations.some(a => a.data.type === 'heart' && a.sessionId === currentSessionId)
  , [annotations, currentSessionId]);

  const issueAnnotation = useMemo(() =>
    annotations.find(a => a.data.type === 'issue' && a.sessionId === currentSessionId)
  , [annotations, currentSessionId]);

  const detailedFeedback = useMemo(() =>
    annotations.find(a => a.data.type === 'detailed_feedback' && a.sessionId === currentSessionId)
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

  const handleDetailedFeedbackClick = () => {
    // Pre-populate form if there's existing detailed feedback
    if (detailedFeedback?.data.feedback) {
      const fb = detailedFeedback.data.feedback;
      setGoodAspects(fb.goodAspects || []);
      setCustomGood(fb.customGood || '');
      setBadAspects(fb.badAspects || []);
      setCustomBad(fb.customBad || '');
      setGeneralComment(fb.generalComment || '');
      setAge(fb.demographics?.age || '');
      setGender(fb.demographics?.gender || '');
      setEthnicity(fb.demographics?.ethnicity || '');
    } else {
      // Reset form
      setGoodAspects([]);
      setCustomGood('');
      setBadAspects([]);
      setCustomBad('');
      setGeneralComment('');
      setAge('');
      setGender('');
      setEthnicity('');
    }
    // Always open local modal for feedback on all devices to minimize page-level client state
    setIsModalOpen(true);
  };

  const handleModalSubmit = async () => {
    // Validate that at least something is provided
    const hasGoodContent = goodAspects.length > 0 || customGood.trim();
    const hasBadContent = badAspects.length > 0 || customBad.trim();
    const hasGeneralContent = generalComment.trim();
    
    if (!hasGoodContent && !hasBadContent && !hasGeneralContent) {
      alert('Please provide at least one piece of feedback: what\'s good, what\'s bad, or a general comment.');
      return;
    }

    setIsUpdating(true);
    setAnimationType('feedback');

    try {
      const feedbackData: DetailedFeedback = {
        goodAspects,
        customGood: customGood.trim() || undefined,
        badAspects,
        customBad: customBad.trim() || undefined,
        generalComment: generalComment.trim() || undefined,
        demographics: {
          age: age || undefined,
          gender: gender || undefined,
          ethnicity: ethnicity || undefined,
        }
      };

      const response = await fetch(`/api/messages/${messageId}/annotations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          type: 'detailed_feedback',
          feedback: feedbackData
        }),
      });

      if (response.ok) {
        const res = await response.json();
        if (res.annotations) {
          onAnnotationChange(res.annotations);
        }
        setIsModalOpen(false);
        onFeedbackToggle?.(false);
      } else {
        console.error('Failed to submit detailed feedback');
      }
    } catch (error) {
      console.error('Error submitting detailed feedback:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleModalDelete = async () => {
    setIsUpdating(true);
    try {
      const response = await fetch(`/api/messages/${messageId}/annotations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'detailed_feedback', feedback: null }),
      });

      if (response.ok) {
        const res = await response.json();
        if (res.annotations) {
          onAnnotationChange(res.annotations);
        }
        setIsModalOpen(false);
        onFeedbackToggle?.(false);
      }
    } catch (error) {
      console.error('Error deleting detailed feedback:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  const toggleGoodAspect = (aspect: string) => {
    setGoodAspects(prev => 
      prev.includes(aspect) 
        ? prev.filter(a => a !== aspect)
        : [...prev, aspect]
    );
  };

  const toggleBadAspect = (aspect: string) => {
    setBadAspects(prev => 
      prev.includes(aspect) 
        ? prev.filter(a => a !== aspect)
        : [...prev, aspect]
    );
  };

  return (
    <>
      <div className="flex items-center gap-3 text-gray-500">
        {/* Heart button */}
        <button
          onClick={handleHeartClick}
          disabled={isUpdating}
          className={`relative p-2 rounded-full transition-all duration-200 ${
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

        {/* Detailed feedback button */}
        <button
          onClick={handleDetailedFeedbackClick}
          disabled={isUpdating}
          className="px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 border disabled:cursor-wait disabled:opacity-75"
          style={{
            background: detailedFeedback ? 'var(--accent-secondary)' : 'var(--surface-elevated)',
            color: detailedFeedback ? 'white' : 'var(--text-primary)',
            borderColor: detailedFeedback ? 'var(--accent-secondary)' : 'var(--border)',
            opacity: detailedFeedback ? 0.9 : 0.8
          }}
          onMouseEnter={(e) => {
            if (!detailedFeedback && !isUpdating) {
              e.currentTarget.style.background = 'var(--border-subtle)';
            }
          }}
          onMouseLeave={(e) => {
            if (!detailedFeedback) {
              e.currentTarget.style.background = 'var(--surface-elevated)';
            }
          }}
        >
          <div className={`flex items-center gap-2 ${animationType === 'feedback' ? 'animate-pulse' : ''}`}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            {detailedFeedback ? 'Edit Feedback' : 'Want to say more?'}
          </div>
        </button>

        {/* Legacy issue button - keep for backwards compatibility */}
        {issueAnnotation && (
          <div className="text-xs px-2 py-1 rounded border"
            style={{
              color: 'var(--brand-black)',
              background: 'var(--accent-warning)',
              borderColor: 'var(--accent-warning)',
              opacity: 0.9
            }}>
            Issue reported
          </div>
        )}
      </div>

      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title="Detailed Feedback"
        maxWidth="3xl"
      >
        <div className="space-y-6 max-h-[70vh] overflow-y-auto">
          {/* What's good section */}
          <div>
            <h3 className="text-lg font-medium mb-3" style={{ color: 'var(--text-primary)' }}>What's good about this response?</h3>
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {GOOD_ASPECTS.map(aspect => (
                  <TagButton
                    key={aspect}
                    label={aspect}
                    selected={goodAspects.includes(aspect)}
                    onClick={() => toggleGoodAspect(aspect)}
                  />
                ))}
              </div>
              <textarea
                value={customGood}
                onChange={(e) => setCustomGood(e.target.value)}
                className="w-full h-20 p-3 border rounded-md focus:ring-2 focus:outline-none text-sm transition-colors"
                style={{
                  background: 'var(--surface)',
                  borderColor: 'var(--border)',
                  color: 'var(--text-primary)',
                }}
                placeholder="Or describe in your own words..."
              />
            </div>
          </div>

          {/* What's bad section */}
          <div>
            <h3 className="text-lg font-medium mb-3" style={{ color: 'var(--text-primary)' }}>What's problematic about this response?</h3>
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {BAD_ASPECTS.map(aspect => (
                  <TagButton
                    key={aspect}
                    label={aspect}
                    selected={badAspects.includes(aspect)}
                    onClick={() => toggleBadAspect(aspect)}
                  />
                ))}
              </div>
              <textarea
                value={customBad}
                onChange={(e) => setCustomBad(e.target.value)}
                className="w-full h-20 p-3 border rounded-md focus:ring-2 focus:outline-none text-sm transition-colors"
                style={{
                  background: 'var(--surface)',
                  borderColor: 'var(--border)',
                  color: 'var(--text-primary)',
                }}
                placeholder="Or describe in your own words..."
              />
            </div>
          </div>

          {/* General comment */}
          <div>
            <h3 className="text-lg font-medium mb-3" style={{ color: 'var(--text-primary)' }}>General comment (optional)</h3>
            <textarea
              value={generalComment}
              onChange={(e) => setGeneralComment(e.target.value)}
              className="w-full h-24 p-3 border rounded-md focus:ring-2 focus:outline-none text-sm transition-colors"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text-primary)'
              }}
              placeholder="Any other thoughts about this response..."
            />
          </div>

          {/* Demographics - optional */}
          <div className="border-t pt-6" style={{ borderColor: 'var(--border)' }}>
            <h3 className="text-lg font-medium mb-3" style={{ color: 'var(--text-primary)' }}>Help us understand our audience (optional)</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Age</label>
                <select
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full p-2 border rounded-md focus:ring-2 focus:outline-none text-sm transition-colors"
                  style={{
                    background: 'var(--surface)',
                    borderColor: 'var(--border)',
                    color: 'var(--text-primary)'
                  }}
                >
                  <option value="">Select age range</option>
                  {AGE_OPTIONS.map(option => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Gender</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full p-2 border rounded-md focus:ring-2 focus:outline-none text-sm transition-colors"
                  style={{
                    background: 'var(--surface)',
                    borderColor: 'var(--border)',
                    color: 'var(--text-primary)'
                  }}
                >
                  <option value="">Select gender</option>
                  {GENDER_OPTIONS.map(option => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Ethnicity</label>
                <select
                  value={ethnicity}
                  onChange={(e) => setEthnicity(e.target.value)}
                  className="w-full p-2 border rounded-md focus:ring-2 focus:outline-none text-sm transition-colors"
                  style={{
                    background: 'var(--surface)',
                    borderColor: 'var(--border)',
                    color: 'var(--text-primary)'
                  }}
                >
                  <option value="">Select ethnicity</option>
                  {ETHNICITY_OPTIONS.map(option => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Submit buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
            {detailedFeedback && (
              <button
                onClick={handleModalDelete}
                disabled={isUpdating}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 disabled:bg-red-300 flex items-center justify-center min-w-[120px]"
              >
                {isUpdating ? <Spinner/> : 'Delete Feedback'}
              </button>
            )}
            <button
              onClick={() => {
                setIsModalOpen(false);
                onFeedbackToggle?.(false);
              }}
              className="px-4 py-2 text-sm font-medium rounded-md transition-colors"
              style={{
                color: 'var(--text-primary)',
                background: 'var(--surface-elevated)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'var(--border-subtle)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'var(--surface-elevated)';
              }}
            >
              Cancel
            </button>
            <button
              onClick={handleModalSubmit}
              disabled={isUpdating}
              className="px-6 py-2 text-sm font-medium text-white rounded-md transition-colors flex items-center justify-center min-w-[140px] disabled:opacity-50"
              style={{ background: 'var(--accent-secondary)' }}
              onMouseEnter={(e) => {
                if (!isUpdating) {
                  e.currentTarget.style.filter = 'brightness(0.9)';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.filter = 'brightness(1)';
              }}
            >
              {isUpdating ? <Spinner/> : (detailedFeedback ? 'Update Feedback' : 'Submit Feedback')}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
