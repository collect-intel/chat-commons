'use client';

import { useState } from 'react';

export default function MessageImage({ src }: { src: string }) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div 
        className="text-sm italic my-4 p-4 rounded-lg border-2 border-dashed flex items-center gap-2"
        style={{
          color: 'var(--accent-danger)',
          borderColor: 'var(--accent-danger)',
          backgroundColor: 'color-mix(in srgb, var(--accent-danger) 5%, transparent)',
        }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"/>
        </svg>
        Could not load image from this URL
      </div>
    );
  }

  return (
    <div className="my-4">
      <img
        src={src}
        alt="An image from the conversation"
        className="max-w-full rounded-xl shadow-sm border transition-all duration-200 hover:shadow-md"
        style={{
          borderColor: 'var(--border)',
        }}
        onError={() => setHasError(true)}
      />
    </div>
  );
}
