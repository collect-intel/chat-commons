'use client';

import React, { useState, useMemo } from 'react';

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

type FeedbackPanelProps = {
  messageId: string;
  annotations: Annotation[];
  onAnnotationChange: (annotations: Annotation[]) => void;
  currentSessionId?: string;
  onClose: () => void;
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
    className="px-3 py-1.5 text-sm rounded-full transition-all border"
    style={{
      background: selected ? 'var(--accent-secondary)' : 'var(--surface-elevated)',
      color: selected ? 'white' : 'var(--text-primary)',
      borderColor: selected ? 'var(--accent-secondary)' : 'var(--border)',
      opacity: selected ? 1 : 0.8
    }}
    onMouseEnter={(e) => {
      if (!selected) {
        e.currentTarget.style.background = 'var(--border-subtle)';
      }
    }}
    onMouseLeave={(e) => {
      if (!selected) {
        e.currentTarget.style.background = 'var(--surface-elevated)';
      }
    }}
  >
    {label}
  </button>
);

export default function FeedbackPanel({
  messageId,
  annotations,
  onAnnotationChange,
  currentSessionId,
  onClose
}: FeedbackPanelProps) {
  const [isUpdating, setIsUpdating] = useState(false);
  
  // Feedback form state
  const [goodAspects, setGoodAspects] = useState<string[]>([]);
  const [customGood, setCustomGood] = useState('');
  const [badAspects, setBadAspects] = useState<string[]>([]);
  const [customBad, setCustomBad] = useState('');
  const [generalComment, setGeneralComment] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('');
  const [ethnicity, setEthnicity] = useState('');

  const detailedFeedback = useMemo(() =>
    annotations.find(a => a.data.type === 'detailed_feedback' && a.sessionId === currentSessionId)
  , [annotations, currentSessionId]);

  // Initialize form with existing feedback if any
  React.useEffect(() => {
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
    }
  }, [detailedFeedback]);

  const handleSubmit = async () => {
    // Validate that at least something is provided
    const hasGoodContent = goodAspects.length > 0 || customGood.trim();
    const hasBadContent = badAspects.length > 0 || customBad.trim();
    const hasGeneralContent = generalComment.trim();
    
    if (!hasGoodContent && !hasBadContent && !hasGeneralContent) {
      alert('Please provide at least one piece of feedback: what\'s good, what\'s bad, or a general comment.');
      return;
    }

    setIsUpdating(true);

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
        onClose();
      } else {
        console.error('Failed to submit detailed feedback');
      }
    } catch (error) {
      console.error('Error submitting detailed feedback:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDelete = async () => {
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
        onClose();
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
    <div className="h-full flex flex-col" style={{ background: 'var(--surface)' }}>
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b" style={{ borderColor: 'var(--border)', background: 'var(--surface-elevated)' }}>
        <h2 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>Detailed Feedback</h2>
        <button
          onClick={onClose}
          className="p-2 rounded-full transition-colors"
          style={{ color: 'var(--text-muted)' }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = 'var(--text-secondary)';
            e.currentTarget.style.background = 'var(--border-subtle)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = 'var(--text-muted)';
            e.currentTarget.style.background = 'transparent';
          }}
          aria-label="Close feedback panel"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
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
              className="w-full h-20 p-3 border rounded-md focus:ring-2 focus:ring-pink-500 focus:outline-none text-sm"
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
              className="w-full h-20 p-3 border rounded-md focus:ring-2 focus:ring-pink-500 focus:outline-none text-sm"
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
            className="w-full h-24 p-3 border rounded-md focus:ring-2 focus:ring-pink-500 focus:outline-none text-sm"
            placeholder="Any other thoughts about this response..."
          />
        </div>

        {/* Demographics - optional */}
        <div className="border-t pt-6" style={{ borderColor: 'var(--border)' }}>
          <h3 className="text-lg font-medium mb-3" style={{ color: 'var(--text-primary)' }}>Help us understand our audience (optional)</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Age</label>
              <select
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full p-2 border rounded-md focus:ring-2 focus:ring-pink-500 focus:outline-none text-sm"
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
                className="w-full p-2 border rounded-md focus:ring-2 focus:ring-pink-500 focus:outline-none text-sm"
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
                className="w-full p-2 border rounded-md focus:ring-2 focus:ring-pink-500 focus:outline-none text-sm"
              >
                <option value="">Select ethnicity</option>
                {ETHNICITY_OPTIONS.map(option => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t p-6" style={{ borderColor: 'var(--border)', background: 'var(--surface-elevated)' }}>
        <div className="flex justify-end gap-3">
          {detailedFeedback && (
            <button
              onClick={handleDelete}
              disabled={isUpdating}
              className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 disabled:bg-red-300 flex items-center justify-center min-w-[120px]"
            >
              {isUpdating ? <Spinner/> : 'Delete Feedback'}
            </button>
          )}
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isUpdating}
            className="px-6 py-2 text-sm font-medium text-white bg-pink-600 rounded-md hover:bg-pink-700 disabled:bg-pink-300 flex items-center justify-center min-w-[140px]"
          >
            {isUpdating ? <Spinner/> : (detailedFeedback ? 'Update Feedback' : 'Submit Feedback')}
          </button>
        </div>
      </div>
    </div>
  );
}
