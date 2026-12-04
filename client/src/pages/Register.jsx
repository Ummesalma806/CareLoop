import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import api, { errMsg } from '../lib/api.js';
import AuthShell from '../components/AuthShell.jsx';

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [orgs, setOrgs] = useState([]);
  const [branches, setBranches] = useState([]);
  const [org, setOrg] = useState('');
  const [form, setForm] = useState({ name: '', email: '', password: '', branch: '' });
  const [busy, setBusy] = useState(false);

  useEffect(() => { api.get('/organizations').then((r) => setOrgs(r.data)).catch(() => {}); }, []);
  // Load the branches of the chosen institute
  useEffect(() => {
    setForm((f) => ({ ...f, branch: '' }));
    if (!org) return setBranches([]);
    api.get('/branches', { params: { organization: org } }).then((r) => setBranches(r.data)).catch(() => {});
  }, [org]);

  if (user) return <Navigate to="/" replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { await register(form); toast.success('Account created'); navigate('/'); }
    catch (err) { toast.error(errMsg(err)); }
    finally { setBusy(false); }
  };

  return (
    <AuthShell title="Create your account" subtitle="Customer signup: choose your institute and branch"
      footer={<p className="mt-5 text-center text-sm text-stone-500">Already have an account? <Link to="/login" className="font-semibold text-brand">Log in</Link></p>}>
      <form onSubmit={submit} className="space-y-4">
        <input className="input" placeholder="Full name" value={form.name} onChange={set('name')} required minLength={2} />
        <input className="input" type="email" placeholder="Email address" value={form.email} onChange={set('email')} required />
        <input className="input" type="password" placeholder="Password (min 6 characters)" value={form.password} onChange={set('password')} required minLength={6} />
        <select className="input" value={org} onChange={(e) => setOrg(e.target.value)} required>
          <option value="">Select your institute</option>
          {orgs.map((o) => <option key={o._id} value={o._id}>{o.name}</option>)}
        </select>
        <select className="input" value={form.branch} onChange={set('branch')} required disabled={!org}>
          <option value="">{org ? (branches.length ? 'Select your branch' : 'This institute has no branches yet') : 'Select an institute first'}</option>
          {branches.map((b) => <option key={b._id} value={b._id}>{b.name} ({b.city})</option>)}
        </select>
        <button className="btn-primary w-full !py-3" disabled={busy}>{busy ? 'Creating…' : 'Sign up'}</button>
      </form>
    </AuthShell>
  );
}
