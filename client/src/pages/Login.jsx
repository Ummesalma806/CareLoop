import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Headphones, Building2, Crown, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import { errMsg } from '../lib/api.js';
import AuthShell from '../components/AuthShell.jsx';

const ROLES = [
  { key: 'customer', label: 'Customer', hint: 'Raise and track my tickets', icon: User },
  { key: 'agent', label: 'Agent', hint: 'Reply to customers in my branch', icon: Headphones },
  { key: 'branch_admin', label: 'Branch admin', hint: 'Manage one branch and its team', icon: Building2 },
  { key: 'super_admin', label: 'Institute owner', hint: 'Manage all branches (super admin)', icon: Crown },
];

// Demo accounts: two institutes are included to show that their data is separate
const DEMO = {
  khi: { name: 'Demo Institute · Karachi', domain: 'careloop.com', owner: 'super@careloop.com' },
  lhr: { name: 'Demo Institute · Lahore', domain: 'careloop.com', owner: 'super@careloop.com' },
  isb: { name: 'Demo Institute · Islamabad', domain: 'careloop.com', owner: 'super@careloop.com' },
  main: { name: 'Sunrise Academy', domain: 'sunrise.com', owner: 'super@sunrise.com' },
};
const demoEmail = (role, code) => {
  const d = DEMO[code];
  if (role === 'super_admin') return d.owner;
  const local = role === 'customer' ? `customer1.${code}` : role === 'agent' ? `agent1.${code}` : `admin.${code}`;
  return `${local}@${d.domain}`;
};

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('khi');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;
  const chosen = ROLES.find((r) => r.key === role);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { await login(email, password, role); navigate('/'); }
    catch (err) { toast.error(errMsg(err)); }
    finally { setBusy(false); }
  };

  const footer = (
    <div className="mt-5 space-y-1 text-center text-sm text-stone-500">
      <p>New customer? <Link to="/register" className="font-semibold text-brand">Create an account</Link></p>
      <p>Own an institute? <Link to="/register-institute" className="font-semibold text-brand">Register your institute</Link></p>
    </div>
  );

  return (
    <AuthShell title={chosen ? `Log in as ${chosen.label}` : 'How do you want to sign in?'} subtitle={chosen ? 'Enter your account details' : 'Choose your role to continue'} footer={footer}>
      <AnimatePresence mode="wait">
        {!chosen ? (
          <motion.div key="roles" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="grid gap-3">
            {ROLES.map(({ key, label, hint, icon: Icon }) => (
              <button key={key} onClick={() => setRole(key)}
                className="flex items-center gap-4 rounded-2xl border border-stone-200 bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-brand hover:shadow-card">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand"><Icon size={20} /></span>
                <span><b className="block">{label}</b><span className="text-sm text-stone-500">{hint}</span></span>
              </button>
            ))}
          </motion.div>
        ) : (
          <motion.div key="form" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <button onClick={() => { setRole(null); setEmail(''); setPassword(''); }} className="mb-4 flex items-center gap-1 text-sm text-stone-500 hover:text-brand"><ArrowLeft size={15} /> Change role</button>
            <form onSubmit={submit} className="space-y-4">
              <input className="input" type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} required />
              <input className="input" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              <button className="btn-primary w-full !py-3" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
            </form>

            <div className="mt-6 rounded-2xl border border-dashed border-stone-300 bg-stone-50/70 p-4">
              <p className="mb-3 text-xs font-semibold text-stone-500">Try a demo {chosen.label.toLowerCase()} account (password: Password123)</p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(DEMO).filter(([c]) => role !== 'super_admin' || c === 'khi' || c === 'main').map(([c, d]) => (
                  <button key={c} type="button" onClick={() => { setCode(c); setEmail(demoEmail(role, c)); setPassword('Password123'); }}
                    className={`rounded-full border px-3 py-1 text-sm transition hover:border-brand hover:text-brand ${code === c && email === demoEmail(role, c) ? 'border-brand bg-white text-brand' : 'border-stone-300 bg-white'}`}>
                    {role === 'super_admin' ? (c === 'main' ? 'Sunrise Academy' : 'Demo Institute') : d.name}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </AuthShell>
  );
}
