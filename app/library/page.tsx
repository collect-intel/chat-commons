'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';

type LibraryItem = {
  id: string;
  publicId: string;
  createdAt: string;
  provider?: string;
  sourceHost?: string;
  prompt?: string;
  response?: string;
};

type LibraryResponse = {
  items: LibraryItem[];
  nextCursor: string | null;
  hasMore: boolean;
};

const PAGE_SIZE = 24;

function formatDate(iso: string) {
  try { return new Date(iso).toLocaleDateString(); } catch { return ''; }
}

function ProviderPill({ provider }: { provider?: string }) {
  const label = provider === 'chatgpt' ? 'ChatGPT' : provider === 'claude' ? 'Claude' : provider === 'gemini' ? 'Gemini' : 'AI';
  const color = provider === 'chatgpt' ? '#10a37f' : provider === 'claude' ? '#8b5cf6' : provider === 'gemini' ? '#2563eb' : '#6b7280';
  return (
    <span className="inline-flex items-center px-2 py-0.5 text-xs rounded-full" style={{ background: `${color}15`, color }}>
      {label}
    </span>
  );
}

function CaptureCard({ item }: { item: LibraryItem }) {
  return (
    <Link href={`/c/${item.publicId}`} className="block group border rounded-lg p-3 hover:shadow-sm transition" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
      <div className="flex items-center justify-between mb-2 gap-2">
        <ProviderPill provider={item.provider} />
        <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{formatDate(item.createdAt)}</span>
      </div>
      <div className="space-y-2">
        {item.prompt && (
          <p className="text-xs line-clamp-2" style={{ color: 'var(--text-secondary)' }}>{item.prompt}</p>
        )}
        {item.response && (
          <p className="text-sm line-clamp-4" style={{ color: 'var(--text-primary)' }}>{item.response}</p>
        )}
      </div>
      <div className="mt-3 flex items-center justify-between">
        <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{item.sourceHost || ''}</span>
        <span className="text-[11px] opacity-0 group-hover:opacity-100 transition" style={{ color: 'var(--text-secondary)' }}>Open →</span>
      </div>
    </Link>
  );
}

export default function LibraryPage() {
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [q, setQ] = useState<string>('');
  const [provider, setProvider] = useState<string>('all');

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return items.filter((it) => {
      if (provider !== 'all' && it.provider !== provider) return false;
      if (!query) return true;
      const hay = `${it.prompt || ''} ${it.response || ''}`.toLowerCase();
      return hay.includes(query);
    });
  }, [items, q, provider]);

  useEffect(() => {
    // initial load
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/captures?limit=${PAGE_SIZE}`, { cache: 'no-store' });
        if (res.ok) {
          const data: LibraryResponse = await res.json();
          setItems(data.items || []);
          setCursor(data.nextCursor);
          setHasMore(Boolean(data.hasMore));
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const loadMore = async () => {
    if (!hasMore || loading) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('limit', String(PAGE_SIZE));
      if (cursor) params.set('cursor', cursor);
      const res = await fetch(`/api/captures?${params.toString()}`, { cache: 'no-store' });
      if (res.ok) {
        const data: LibraryResponse = await res.json();
        setItems((prev) => [...prev, ...(data.items || [])]);
        setCursor(data.nextCursor);
        setHasMore(Boolean(data.hasMore));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen" style={{ background: 'var(--background)' }}>
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6 flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
          <h1 className="text-2xl font-bold">Public Library</h1>
          <div className="flex gap-2 items-center w-full md:w-auto">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search text…"
              className="w-full md:w-64 px-3 py-2 text-sm rounded border"
              style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            />
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              className="px-3 py-2 text-sm rounded border"
              style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            >
              <option value="all">All providers</option>
              <option value="chatgpt">ChatGPT</option>
              <option value="claude">Claude</option>
              <option value="gemini">Gemini</option>
            </select>
          </div>
        </div>

        <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
          {filtered.map((it) => (
            <CaptureCard key={it.id} item={it} />
          ))}
        </div>

        <div className="flex justify-center mt-8">
          {hasMore ? (
            <button
              onClick={loadMore}
              disabled={loading}
              className="px-4 py-2 text-sm font-medium rounded-lg border disabled:opacity-50"
              style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            >
              {loading ? 'Loading…' : 'Load more'}
            </button>
          ) : (
            <span className="text-sm" style={{ color: 'var(--text-muted)' }}>No more results</span>
          )}
        </div>
      </div>
    </main>
  );
}


