import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../lib/api.js';

// A few replies to start with. {{customer}}, {{agent}} and {{ticket}} are filled in when a reply is used.
const STARTERS = [
  ['Acknowledge', 'Hi {{customer}}, thanks for contacting us. I’ve picked up {{ticket}} and I’m looking into it now. I’ll update you shortly. Thanks, {{agent}}'],
  ['Need more details', 'Hi {{customer}}, to help with {{ticket}} could you share a few more details? Please tell us where and when it happens, and attach a photo if you can. Thanks, {{agent}}'],
  ['Working on it', 'Hi {{customer}}, our team is working on this and we expect to have it fixed soon. We’ll let you know as soon as it’s done. Thanks, {{agent}}'],
  ['Sorry for the delay', 'Hi {{customer}}, sorry for the delay on {{ticket}}. It is taking longer than planned and we’re working to finish it as soon as possible. Thanks, {{agent}}'],
  ['Resolved', 'Hi {{customer}}, we’ve resolved {{ticket}}. Please check and let us know if everything works for you. You can close the ticket once you’re satisfied. Thanks, {{agent}}'],
];

const EMPTY = { id: null, title: '', body: '' };

// Admin tab: create, edit and delete the institute's canned replies
export default function CannedManager() {
  const [items, setItems] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [confirmId, setConfirmId] = useState(null);

  const load = useCallback(() => api.get('/canned').then((r) => setItems(r.data)).catch((e) => { setItems([]); toast.error(errMsg(e)); }), []);
  useEffect(() => { load(); }, [load]);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = { title: form.title, body: form.body };
      if (form.id) await api.put(`/canned/${form.id}`, payload); else await api.post('/canned', payload);
      toast.success(form.id ? 'Reply updated' : 'Reply added');
      setForm(EMPTY);
      await load();
    } catch (err) { toast.error(errMsg(err)); }
    finally { setBusy(false); }
  };

  const remove = async (id) => {
    try { await api.delete(`/canned/${id}`); setConfirmId(null); if (form.id === id) setForm(EMPTY); await load(); toast.success('Reply deleted'); }
    catch (err) { toast.error(errMsg(err)); }
  };

  const addStarters = async () => {
    setBusy(true);
    try {
      for (const [title, body] of STARTERS) await api.post('/canned', { title, body });
      toast.success('Starter replies added');
      await load();
    } catch (err) { toast.error(errMsg(err)); }
    finally { setBusy(false); }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
      <div className="space-y-3">
        {items === null && [0, 1, 2].map((i) => <div key={i} className="h-20 animate-pulse rounded-2xl bg-stone-200/70" />)}
        {items && items.length === 0 && (
          <div className="card text-center">
            <p className="font-semibold">No canned replies yet</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-stone-500">Saved replies let agents answer common questions with one click. Start with a ready-made set, or write your own.</p>
            <button className="btn-primary mt-4" onClick={addStarters} disabled={busy}>{busy ? 'Adding…' : 'Add starter replies'}</button>
          </div>
        )}
        {items && items.map((r) => (
          <div key={r._id} className="card !p-4">
            <div className="flex items-start justify-between gap-3">
              <b>{r.title}</b>
              <div className="flex shrink-0 gap-1.5">
                <button className="btn-ghost !px-2.5 !py-1.5 text-xs" onClick={() => setForm({ id: r._id, title: r.title, body: r.body })} aria-label={`Edit ${r.title}`}><Pencil size={13} /></button>
                {confirmId === r._id ? (
                  <button className="btn !px-2.5 !py-1.5 text-xs bg-red-600 text-white hover:bg-red-700" onClick={() => remove(r._id)}>Confirm delete</button>
                ) : (
                  <button className="btn-ghost !px-2.5 !py-1.5 text-xs" onClick={() => setConfirmId(r._id)} aria-label={`Delete ${r.title}`}><Trash2 size={13} /></button>
                )}
              </div>
            </div>
            <p className="mt-1.5 whitespace-pre-wrap text-sm text-stone-600">{r.body}</p>
          </div>
        ))}
      </div>

      <form onSubmit={save} className="card h-fit space-y-3 lg:sticky lg:top-6">
        <h2 className="flex items-center gap-2 font-bold"><Plus size={18} className="text-brand" /> {form.id ? 'Edit reply' : 'New reply'}</h2>
        <input className="input" placeholder="Title, e.g. Need more details" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required minLength={2} maxLength={60} />
        <textarea className="input min-h-32" placeholder="Reply text" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} required minLength={2} maxLength={2000} />
        <p className="text-xs text-stone-500">Use <code className="rounded bg-stone-100 px-1">{'{{customer}}'}</code>, <code className="rounded bg-stone-100 px-1">{'{{agent}}'}</code> and <code className="rounded bg-stone-100 px-1">{'{{ticket}}'}</code>. They are filled in with the real names when an agent uses the reply.</p>
        <div className="flex gap-2">
          <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : form.id ? 'Save changes' : 'Add reply'}</button>
          {form.id && <button type="button" className="btn-ghost" onClick={() => setForm(EMPTY)}>Cancel</button>}
        </div>
      </form>
    </div>
  );
}
