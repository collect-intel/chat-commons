'use client';

import { useEffect } from 'react';

export default function CaptureWaiter({ captureId }: { captureId: string }) {
  useEffect(() => {
    let cancelled = false;
    let intervalId: any;

    const check = async () => {
      try {
        const res = await fetch(`/api/captures/${captureId}`);
        if (!cancelled && res.ok) {
          const data = await res.json();
          if (data?.publicId && typeof window !== 'undefined') {
            const targetUrl = `/c/${data.publicId}`;
            if (window.location.pathname !== targetUrl) {
              window.history.replaceState(null, '', targetUrl);
            }
          }
          // Force a reload to have server render the now-available capture
          window.location.reload();
        }
      } catch {}
    };

    check();
    intervalId = setInterval(check, 2000);
    return () => { cancelled = true; clearInterval(intervalId); };
  }, [captureId]);

  return null;
}


