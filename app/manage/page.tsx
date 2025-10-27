"use client";
import { useEffect, useState } from 'react';

type CaptureItem = { publicId: string; sourceUrl: string; createdAt: string; meta?: any };
type ConversationItem = { publicId: string; sourceUrl: string | null; createdAt: string; accessLevel: string };

export default function ManagePage() {
  const [token, setToken] = useState<string>("");
  const [captures, setCaptures] = useState<CaptureItem[]>([]);
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");

  async function fetchItems() {
    if (!token) return;
    setLoading(true); setError("");
    try {
      const res = await fetch('/api/owner/items', { headers: { 'X-Owner-Token': token } });
      if (!res.ok) throw new Error('Fetch failed');
      const data = await res.json();
      setCaptures(data.captures || []);
      setConversations(data.conversations || []);
    } catch (e: any) { setError(e?.message || 'Failed to fetch'); }
    finally { setLoading(false); }
  }

  async function deleteCapture(publicId: string) {
    if (!token) return;
    if (!confirm('Delete this capture?')) return;
    const res = await fetch(`/api/captures/${publicId}`, { method: 'DELETE', headers: { 'X-Owner-Token': token } });
    if (res.ok) setCaptures(prev => prev.filter(a => a.publicId !== publicId));
  }

  async function deleteConversation(publicId: string) {
    if (!token) return;
    if (!confirm('Delete this conversation?')) return;
    const res = await fetch(`/api/conversations/${publicId}`, { method: 'DELETE', headers: { 'X-Owner-Token': token } });
    if (res.ok) setConversations(prev => prev.filter(c => c.publicId !== publicId));
  }

  async function deleteAll() {
    if (!token) return;
    if (!confirm('Delete ALL your items? This cannot be undone.')) return;
    const res = await fetch('/api/owner/delete-all', { method: 'POST', headers: { 'X-Owner-Token': token } });
    if (res.ok) { setCaptures([]); setConversations([]); }
  }

  useEffect(() => { /* no-op */ }, []);

  return (
    <div className="max-w-3xl mx-auto p-4 space-y-4">
      <h1 className="text-2xl font-semibold">Manage Your Items</h1>
      <p className="text-sm text-gray-500">Paste your owner token to view and delete your captures and conversations.</p>
      <div className="flex gap-2">
        <input value={token} onChange={e => setToken(e.target.value)} placeholder="Owner token" className="border rounded px-3 py-2 grow" />
        <button onClick={fetchItems} className="px-3 py-2 bg-black text-white rounded">Load</button>
        <button onClick={deleteAll} className="px-3 py-2 bg-red-600 text-white rounded">Delete All</button>
      </div>
      {loading && <div>Loading…</div>}
      {error && <div className="text-red-600">{error}</div>}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h2 className="font-medium mb-2">Captures</h2>
          <ul className="space-y-2">
            {captures.map(a => (
              <li key={a.publicId} className="border rounded p-2 flex items-center justify-between">
                <div className="min-w-0">
                  <div className="truncate text-sm">{a.sourceUrl}</div>
                  <div className="text-xs text-gray-500">{a.publicId}</div>
                </div>
                <div className="flex items-center gap-2">
                  <a className="text-blue-600 text-sm" href={`/c/${a.publicId}`} target="_blank" rel="noreferrer">View</a>
                  <button className="text-red-600 text-sm" onClick={() => deleteCapture(a.publicId)}>Delete</button>
                </div>
              </li>
            ))}
            {captures.length === 0 && <li className="text-sm text-gray-500">No captures.</li>}
          </ul>
        </div>
        <div>
          <h2 className="font-medium mb-2">Conversations</h2>
          <ul className="space-y-2">
            {conversations.map(c => (
              <li key={c.publicId} className="border rounded p-2 flex items-center justify-between">
                <div className="min-w-0">
                  <div className="truncate text-sm">{c.sourceUrl || '(no URL)'} — {c.accessLevel}</div>
                  <div className="text-xs text-gray-500">{c.publicId}</div>
                </div>
                <div className="flex items-center gap-2">
                  <a className="text-blue-600 text-sm" href={`/conversation/${c.publicId}`} target="_blank" rel="noreferrer">View</a>
                  <button className="text-red-600 text-sm" onClick={() => deleteConversation(c.publicId)}>Delete</button>
                </div>
              </li>
            ))}
            {conversations.length === 0 && <li className="text-sm text-gray-500">No conversations.</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}


