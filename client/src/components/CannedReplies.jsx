import { useEffect, useRef, useState } from 'react';
import { MessageSquare, Search } from 'lucide-react';
import api from '../lib/api.js';

// Fills {{customer}}, {{agent}} and {{ticket}} in a saved reply
export const fillReply = (text, vars = {}) =>
  text
    .replaceAll('{{customer}}', vars.customer || 'there')
    .replaceAll('{{agent}}', vars.agent || '')
    .replaceAll('{{ticket}}', vars.ticket || 'your ticket');

// Button + small menu. onPick(text) receives the finished text to put in the reply box.
export default function CannedReplies({ onPick, vars }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(null); // null = not loaded yet
  const [failed, setFailed] = useState(false);
  const [q, setQ] = useState('');
  const box = useRef(null);

  useEffect(() => {
    if (!open || items) return;
    api.get('/canned').then((r) => setItems(r.data)).catch(() => { setItems([]); setFailed(true); });
  }, [open, items]);

  // Close on outside click or Escape
  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, [open]);

  const shown = (items || []).filter((r) => `${r.title} ${r.body}`.toLowerCase().includes(q.trim().toLowerCase()));
  const pick = (r) => { onPick(fillReply(r.body, vars)); setOpen(false); setQ(''); };

  return (
    <div className="relative" ref={box}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
        className="flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm font-medium text-stone-600 transition hover:border-brand hover:text-brand">
        <MessageSquare size={15} /> Canned replies
      </button>
      {open && (
        <div className="absolute bottom-full left-0 z-20 mb-2 w-80 max-w-[85vw] overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-card">
          <div className="relative border-b border-stone-100 p-2">
            <Search size={14} className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-stone-400" />
            <input className="input !rounded-lg !py-1.5 !pl-8 text-sm" placeholder="Search replies" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
          </div>
          <div className="max-h-64 overflow-y-auto p-1">
            {items === null && <p className="p-3 text-sm text-stone-500">Loading…</p>}
            {failed && <p className="p-3 text-sm text-red-600">Couldn’t load canned replies.</p>}
            {items && !failed && items.length === 0 && <p className="p-3 text-sm text-stone-500">No canned replies yet. Ask an admin to add some under Branches and team.</p>}
            {items && items.length > 0 && shown.length === 0 && <p className="p-3 text-sm text-stone-500">Nothing matches “{q}”.</p>}
            {shown.map((r) => (
              <button key={r._id} type="button" onClick={() => pick(r)} className="block w-full rounded-xl px-3 py-2 text-left transition hover:bg-brand/5">
                <b className="block text-sm">{r.title}</b>
                <span className="block truncate text-xs text-stone-500">{fillReply(r.body, vars)}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
