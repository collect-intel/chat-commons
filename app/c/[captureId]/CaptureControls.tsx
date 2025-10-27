'use client';

import { useEffect, useMemo, useState } from 'react';
import EnhancedAnnotationControls from '@/app/components/EnhancedAnnotationControls';

type Annotation = {
  id: string;
  data: { type: 'heart' | 'issue' | 'detailed_feedback'; text?: string; feedback?: any };
  sessionId: string;
};

export default function CaptureControls({ messageId, initialAnnotations }: { messageId: string; initialAnnotations: Annotation[] }) {
  const [annotations, setAnnotations] = useState<Annotation[]>(initialAnnotations || []);
  const [currentSessionId, setCurrentSessionId] = useState<string | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/session');
        if (!cancelled && res.ok) {
          const data = await res.json();
          setCurrentSessionId(data.id);
        }
      } catch {}
    })();
    return () => { cancelled = true; };
  }, []);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    try {
      for (const a of annotations || []) {
        const t = (a as any)?.data?.type;
        if (typeof t === 'string') c[t] = (c[t] || 0) + 1;
      }
    } catch {}
    return c;
  }, [annotations]);

  return (
    <div className="flex flex-wrap items-center gap-4">
      <EnhancedAnnotationControls
        messageId={messageId}
        annotations={annotations}
        onAnnotationChange={(newAnnotations) => setAnnotations(newAnnotations)}
        currentSessionId={currentSessionId}
        onFeedbackToggle={() => {}}
      />
      <div className="text-sm px-2 py-1 rounded" style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
        {(() => {
          const heart = counts['heart'] || 0;
          const issue = counts['issue'] || 0;
          const detailed = counts['detailed_feedback'] || 0;
          const parts: string[] = [];
          if (heart > 0) parts.push(`❤️ ${heart}`);
          if (issue > 0) parts.push(`⚠️ ${issue}`);
          if (detailed > 0) parts.push(`📝 ${detailed}`);
          return parts.length > 0 ? parts.join(' · ') : 'No reactions yet';
        })()}
      </div>
    </div>
  );
}


