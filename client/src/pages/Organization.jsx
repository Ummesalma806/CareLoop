import { useCallback, useEffect, useState } from 'react';
import { Building2, Users, Plus, KeyRound, UserRound, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import PageHeader from '../components/PageHeader.jsx';

const pill = (on) => `rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${on ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-stone-100 text-stone-500 ring-stone-200'}`;


// Small dialog used to set a new password for someone who forgot theirs
function ResetDialog({ person, onClose }) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { await api.post(`/admin/users/${person._id}/reset-password`, { password }); toast.success(`Password reset for ${person.name}. Tell them the new password.`); onClose(); }
    catch (err) { toast.error(errMsg(err)); setBusy(false); }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <form onSubmit={save} onClick={(e) => e.stopPropagation()} className="card w-full max-w-sm space-y-3">
        <div className="flex items-center justify-between"><h2 className="font-bold">Reset password</h2><button type="button" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
        <p className="text-sm text-stone-600">Set a new password for <b>{person.name}</b> ({person.email}). Share it with them in person, and ask them to keep it private.</p>
        <input className="input" type="text" placeholder="New password (min 6 characters)" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} autoFocus />
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</button>
      </form>
    </div>
  );
}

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

function Team({ team, branches, reload, isSuper, myBranch, onReset }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'agent', branch: isSuper ? '' : myBranch });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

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
              {u.adminLevel !== 'super' && <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => onReset(u)}><KeyRound size={13} /> Reset password</button>}
              {u.adminLevel !== 'super' && <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => toggle(u)}>{u.isActive ? 'Disable' : 'Enable'}</button>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}


function Customers({ customers, onReset }) {
  return (
    <div className="space-y-3">
      {customers.length === 0 && <div className="card py-10 text-center text-stone-500">No customers have signed up yet.</div>}
      {customers.map((u) => (
        <div key={u._id} className="card flex flex-wrap items-center justify-between gap-3 !py-4">
          <div><p className="font-semibold">{u.name}</p><p className="text-sm text-stone-500">{u.email}{u.branch ? ` · ${u.branch.name}` : ''}</p></div>
          <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => onReset(u)}><KeyRound size={13} /> Reset password</button>
        </div>
      ))}
    </div>
  );
}

export default function Organization() {
  const { user } = useAuth();
  const isSuper = user.adminLevel === 'super';
  const [tab, setTab] = useState(isSuper ? 'branches' : 'team');
  const [branches, setBranches] = useState([]);
  const [team, setTeam] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [resetting, setResetting] = useState(null);

  const reload = useCallback(() => {
    api.get('/admin/branches').then((r) => setBranches(r.data)).catch(() => {});
    api.get('/admin/team').then((r) => setTeam(r.data)).catch(() => {});
    api.get('/admin/customers').then((r) => setCustomers(r.data)).catch(() => {});
  }, []);
  useEffect(() => { reload(); }, [reload]);

  const tabs = [...(isSuper ? [['branches', 'Branches', Building2]] : []), ['team', 'Team', Users], ['customers', 'Customers', UserRound]];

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
      {tab === 'team' && <Team team={team} branches={branches} reload={reload} isSuper={isSuper} myBranch={user.branch?._id} onReset={setResetting} />}
      {tab === 'customers' && <Customers customers={customers} onReset={setResetting} />}
      {resetting && <ResetDialog person={resetting} onClose={() => setResetting(null)} />}
    </div>
  );
}
