import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import api from '../lib/api.js';
import { fmt } from '../lib/format.js';

export default function NotificationBell() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const box = useRef(null);

  const load = useCallback(() => {
    api.get('/notifications').then((r) => { setItems(r.data.items); setUnread(r.data.unread); }).catch(() => {});
  }, []);

  // Check for new notifications every 20 seconds
  useEffect(() => {
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [load]);

  // Close the panel when clicking outside it
  useEffect(() => {
    const close = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const openItem = async (n) => {
    setOpen(false);
    if (!n.read) { api.patch(`/notifications/${n._id}/read`).then(load).catch(() => {}); }
    if (n.ticket) navigate(`/tickets/${n.ticket}`);
  };
  const readAll = () => api.patch('/notifications/read-all').then(load).catch(() => {});

  return (
    <div className="relative" ref={box}>
      <button onClick={() => { setOpen(!open); if (!open) load(); }} className="btn-ghost relative !px-3 !py-2" aria-label="Notifications">
        <Bell size={18} />
        {unread > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-coral px-1 text-[11px] font-bold text-white">{unread > 9 ? '9+' : unread}</span>}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(22rem,90vw)] overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-card">
          <div className="flex items-center justify-between border-b border-stone-100 px-4 py-3">
            <span className="font-bold">Notifications</span>
            {unread > 0 && <button onClick={readAll} className="flex items-center gap-1 text-xs font-semibold text-brand"><CheckCheck size={14} /> Mark all read</button>}
          </div>
          <div className="max-h-96 overflow-y-auto">
            {items.length === 0 && <p className="px-4 py-10 text-center text-sm text-stone-500">You are all caught up.</p>}
            {items.map((n) => (
              <button key={n._id} onClick={() => openItem(n)} className={`block w-full border-b border-stone-100 px-4 py-3 text-left transition hover:bg-stone-50 ${n.read ? '' : 'bg-brand/5'}`}>
                <div className="flex items-start gap-2">
                  {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-coral" />}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{n.title}</p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-stone-600">{n.message}</p>
                    <p className="mt-1 text-[11px] text-stone-400">{fmt(n.createdAt)}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
