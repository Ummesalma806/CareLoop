import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import { errMsg } from '../lib/api.js';
import AuthShell from '../components/AuthShell.jsx';

export default function RegisterInstitute() {
  const { user, registerInstitute } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ institute: '', name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await registerInstitute(form);
      toast.success('Institute registered. Now add your first branch.');
      navigate('/admin/organization');
    } catch (err) { toast.error(errMsg(err)); setBusy(false); }
  };

  return (
    <AuthShell title="Register your institute" subtitle="You become the institute owner (super admin). Next you add branches and your team."
      footer={<p className="mt-5 text-center text-sm text-stone-500">Already registered? <Link to="/login" className="font-semibold text-brand">Log in</Link></p>}>
      <form onSubmit={submit} className="space-y-4">
        <input className="input" placeholder="Institute name" value={form.institute} onChange={set('institute')} required minLength={2} />
        <input className="input" placeholder="Your full name" value={form.name} onChange={set('name')} required minLength={2} />
        <input className="input" type="email" placeholder="Your email address" value={form.email} onChange={set('email')} required />
        <input className="input" type="password" placeholder="Password (min 6 characters)" value={form.password} onChange={set('password')} required minLength={6} />
        <button className="btn-primary w-full !py-3" disabled={busy}>{busy ? 'Registering…' : 'Register institute'}</button>
      </form>
    </AuthShell>
  );
}
