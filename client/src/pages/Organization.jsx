import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Users, Plus, KeyRound, Settings, Trash2, Upload, MessageSquare } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import PageHeader from '../components/PageHeader.jsx';
import CannedManager from '../components/CannedManager.jsx';

const pill = (on) => `rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${on ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-stone-100 text-stone-500 ring-stone-200'}`;

function Branches({ branches, reload }) {
  const [form, setForm] = useState({ name: '', code: '', city: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const add = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { await api.post('/admin/branches', form); toast.success('Branch added'); setForm({ name: '', code: '', city: '' }); reload(); }
    catch (err) { toast.error(errMsg(err)); }
    finally { setBusy(false); }
  };
  const toggle = (b) => api.patch(`/admin/branches/${b._id}/toggle`).then(reload).catch((e) => toast.error(errMsg(e)));

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <form onSubmit={add} className="card h-fit space-y-3">
        <h2 className="font-bold">Add a branch</h2>
        <input className="input" placeholder="Branch name (e.g. Karachi Central)" value={form.name} onChange={set('name')} required minLength={2} />
        <input className="input" placeholder="Short code (e.g. KHI)" value={form.code} onChange={set('code')} required minLength={2} maxLength={5} />
        <input className="input" placeholder="City" value={form.city} onChange={set('city')} required minLength={2} />
        <button className="btn-primary w-full" disabled={busy}><Plus size={16} /> Add branch</button>
        <p className="text-xs text-stone-500">The code is used in ticket numbers, like KHI-0001.</p>
      </form>
      <div className="space-y-3 lg:col-span-2">
        {branches.length === 0 && <div className="card py-10 text-center text-stone-500">No branches yet. Add your first branch so customers can sign up.</div>}
        {branches.map((b) => (
          <div key={b._id} className="card flex flex-wrap items-center justify-between gap-3 !py-4">
            <div><p className="font-semibold">{b.name}</p><p className="text-sm text-stone-500">{b.city} · code {b.code}</p></div>
            <div className="flex items-center gap-3">
              <span className={pill(b.isActive)}>{b.isActive ? 'Active' : 'Disabled'}</span>
              <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => toggle(b)}>{b.isActive ? 'Disable' : 'Enable'}</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Team({ team, branches, reload, isSuper, myBranch }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'agent', branch: isSuper ? '' : myBranch });
  const [busy, setBusy] = useState(false);
  const [resetId, setResetId] = useState(null); // team member whose password is being reset
  const [newPw, setNewPw] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const resetPassword = async (e, u) => {
    e.preventDefault();
    setPwBusy(true);
    try {
      await api.patch(`/admin/team/${u._id}/password`, { password: newPw });
      toast.success(`New password set for ${u.name}. Share it with them directly.`);
      setResetId(null); setNewPw('');
    } catch (err) { toast.error(errMsg(err)); }
    finally { setPwBusy(false); }
  };

  const add = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/admin/team', form);
      toast.success('Account created. Share the email and password with them.');
      setForm({ ...form, name: '', email: '', password: '' });
      reload();
    } catch (err) { toast.error(errMsg(err)); }
    finally { setBusy(false); }
  };
  const toggle = (u) => api.patch(`/admin/team/${u._id}/toggle`).then(reload).catch((e) => toast.error(errMsg(e)));
  const roleLabel = (u) => (u.role === 'agent' ? 'Agent' : u.adminLevel === 'super' ? 'Institute owner' : 'Branch admin');

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <form onSubmit={add} className="card h-fit space-y-3">
        <h2 className="font-bold">Add a team member</h2>
        <input className="input" placeholder="Full name" value={form.name} onChange={set('name')} required minLength={2} />
        <input className="input" type="email" placeholder="Email address" value={form.email} onChange={set('email')} required />
        <input className="input" type="text" placeholder="Temporary password (min 6)" value={form.password} onChange={set('password')} required minLength={6} />
        {isSuper && (
          <select className="input" value={form.role} onChange={set('role')}>
            <option value="agent">Agent</option>
            <option value="branch_admin">Branch admin</option>
          </select>
        )}
        {isSuper && (
          <select className="input" value={form.branch} onChange={set('branch')} required>
            <option value="">{branches.length ? 'Select a branch' : 'Add a branch first'}</option>
            {branches.filter((b) => b.isActive).map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
          </select>
        )}
        <button className="btn-primary w-full" disabled={busy || (isSuper && !branches.length)}><Plus size={16} /> Create account</button>
      </form>
      <div className="space-y-3 lg:col-span-2">
        {team.length === 0 && <div className="card py-10 text-center text-stone-500">No team members yet.</div>}
        {team.map((u) => (
          <div key={u._id} className="card flex flex-wrap items-center justify-between gap-3 !py-4">
            <div><p className="font-semibold">{u.name}</p><p className="text-sm text-stone-500">{u.email} · {roleLabel(u)}{u.branch ? ` · ${u.branch.name}` : ''}</p></div>
            <div className="flex items-center gap-3">
              <span className={pill(u.isActive)}>{u.isActive ? 'Active' : 'Disabled'}</span>
              {isSuper && u.adminLevel !== 'super' && (
                <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => { setResetId(resetId === u._id ? null : u._id); setNewPw(''); }}><KeyRound size={13} /> Reset password</button>
              )}
              {u.adminLevel !== 'super' && <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => toggle(u)}>{u.isActive ? 'Disable' : 'Enable'}</button>}
            </div>
            {resetId === u._id && (
              <form onSubmit={(e) => resetPassword(e, u)} className="flex w-full flex-wrap items-center gap-2 border-t border-stone-100 pt-3">
                <input className="input !w-auto min-w-0 flex-1" type="text" placeholder="New temporary password (min 6)" value={newPw} onChange={(e) => setNewPw(e.target.value)} required minLength={6} autoFocus />
                <button className="btn-primary !px-4 !py-2" disabled={pwBusy}>{pwBusy ? 'Saving…' : 'Save password'}</button>
                <button type="button" className="btn-ghost !px-4 !py-2" onClick={() => { setResetId(null); setNewPw(''); }}>Cancel</button>
              </form>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function InstituteSettings({ user, refreshUser, logout }) {
  const navigate = useNavigate();
  const orgName = user.organization?.name || '';
  const [name, setName] = useState(orgName);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [confirmName, setConfirmName] = useState('');
  const [password, setPassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const fileRef = useRef(null);
  const [logoBusy, setLogoBusy] = useState(false);
  const logoUrl = user.organization?.logo?.url;

  const pickLogo = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // lets the same file be picked again
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return toast.error('Logo must be a JPG, PNG or WEBP image');
    if (file.size > 1024 * 1024) return toast.error('Logo must be 1 MB or smaller');
    setLogoBusy(true);
    try {
      const fd = new FormData();
      fd.append('logo', file);
      await api.put('/admin/organization/logo', fd);
      await refreshUser();
      toast.success('Logo updated');
    } catch (err) { toast.error(errMsg(err)); }
    finally { setLogoBusy(false); }
  };
  const dropLogo = async () => {
    setLogoBusy(true);
    try { await api.delete('/admin/organization/logo'); await refreshUser(); toast.success('Logo removed'); }
    catch (err) { toast.error(errMsg(err)); }
    finally { setLogoBusy(false); }
  };

  const rename = async (e) => {
    e.preventDefault();
    setSaving(true);
    try { await api.patch('/admin/organization', { name }); await refreshUser(); toast.success('Institute name updated'); }
    catch (err) { toast.error(errMsg(err)); }
    finally { setSaving(false); }
  };

  const nameMatches = confirmName.trim().toLowerCase() === orgName.toLowerCase();
  const remove = async (e) => {
    e.preventDefault();
    setDeleting(true);
    try {
      await api.delete('/admin/organization', { data: { confirmName, password } });
      toast.success('Institute and all its data deleted');
      logout();
      navigate('/login', { replace: true });
    } catch (err) { toast.error(errMsg(err)); setDeleting(false); }
  };

  return (
    <div className="max-w-2xl space-y-5">
      <div className="card space-y-3">
        <h2 className="font-bold">Institute logo <span className="text-sm font-normal text-stone-400">(optional)</span></h2>
        <p className="text-sm text-stone-500">Shown next to your institute name on the login page and in the sidebar. PNG, JPG or WEBP, up to 1 MB. Square images look best.</p>
        <div className="flex flex-wrap items-center gap-4">
          {logoUrl
            ? <img src={logoUrl} alt="" className="h-16 w-16 rounded-2xl border border-stone-200 bg-white object-contain" />
            : <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand to-brand-light font-display text-lg font-bold text-white">{orgName.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}</span>}
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={pickLogo} />
          <button type="button" className="btn-primary" disabled={logoBusy} onClick={() => fileRef.current?.click()}><Upload size={16} /> {logoBusy ? 'Working…' : logoUrl ? 'Change logo' : 'Upload logo'}</button>
          {logoUrl && <button type="button" className="btn-ghost" disabled={logoBusy} onClick={dropLogo}>Remove logo</button>}
        </div>
      </div>

      <form onSubmit={rename} className="card space-y-3">
        <h2 className="font-bold">Institute name</h2>
        <p className="text-sm text-stone-500">Typed it wrong? Change it here. Customers and staff will see the new name everywhere.</p>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={80} />
        <button className="btn-primary" disabled={saving || name.trim() === orgName}>{saving ? 'Saving…' : 'Save name'}</button>
      </form>

      <div className="card space-y-3 !border-red-200">
        <h2 className="font-bold text-red-700">Delete this institute</h2>
        <p className="text-sm text-stone-600">
          This permanently deletes <b>{orgName}</b> and everything in it: branches, every team and customer account, tickets, replies, attachments, notifications, ratings and help-center articles. It can’t be undone.
        </p>
        {!confirming ? (
          <button type="button" className="btn border border-red-300 bg-white text-red-700 hover:bg-red-50" onClick={() => setConfirming(true)}><Trash2 size={16} /> Delete institute…</button>
        ) : (
          <form onSubmit={remove} className="space-y-3 border-t border-red-100 pt-3">
            <label className="block text-sm text-stone-600">Type <b>{orgName}</b> to confirm
              <input className="input mt-1.5" value={confirmName} onChange={(e) => setConfirmName(e.target.value)} autoComplete="off" required />
            </label>
            <label className="block text-sm text-stone-600">Your password
              <input className="input mt-1.5" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </label>
            <div className="flex gap-2">
              <button className="btn bg-red-600 text-white hover:bg-red-700" disabled={!nameMatches || !password || deleting}>{deleting ? 'Deleting…' : 'Delete everything'}</button>
              <button type="button" className="btn-ghost" onClick={() => { setConfirming(false); setConfirmName(''); setPassword(''); }}>Cancel</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default function Organization() {
  const { user, refreshUser, logout } = useAuth();
  const isSuper = user.adminLevel === 'super';
  const [tab, setTab] = useState(isSuper ? 'branches' : 'team');
  const [branches, setBranches] = useState([]);
  const [team, setTeam] = useState([]);

  const reload = useCallback(() => {
    api.get('/admin/branches').then((r) => setBranches(r.data)).catch(() => {});
    api.get('/admin/team').then((r) => setTeam(r.data)).catch(() => {});
  }, []);
  useEffect(() => { reload(); }, [reload]);

  const tabs = [...(isSuper ? [['branches', 'Branches', Building2]] : []), ['team', 'Team', Users], ['canned', 'Canned replies', MessageSquare], ...(isSuper ? [['settings', 'Institute settings', Settings]] : [])];

  return (
    <div>
      <PageHeader title={isSuper ? 'Branches and team' : 'Your team'} subtitle={`${user.organization?.name || 'Your institute'}${isSuper ? '' : ' · ' + (user.branch?.name || '')}`} />
      <div className="mb-5 flex gap-2">
        {tabs.map(([key, label, Icon]) => (
          <button key={key} onClick={() => setTab(key)}
            className={`flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-semibold transition ${tab === key ? 'border-brand bg-brand text-white shadow-glow' : 'border-stone-300 bg-white/80 hover:border-brand'}`}>
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>
      {tab === 'branches' && isSuper && <Branches branches={branches} reload={reload} />}
      {tab === 'team' && <Team team={team} branches={branches} reload={reload} isSuper={isSuper} myBranch={user.branch?._id} />}
      {tab === 'canned' && <CannedManager />}
      {tab === 'settings' && isSuper && <InstituteSettings user={user} refreshUser={refreshUser} logout={logout} />}
    </div>
  );
}
