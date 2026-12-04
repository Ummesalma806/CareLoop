import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Headphones, Building2, Crown, ArrowLeft, ChevronRight, Plus, KeyRound, Info } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import api, { errMsg } from '../lib/api.js';
import AuthShell from '../components/AuthShell.jsx';

const ROLES = [
  { key: 'customer', label: 'Customer', hint: 'Raise and track my tickets', icon: User },
  { key: 'agent', label: 'Agent', hint: 'Reply to customers in my branch', icon: Headphones },
  { key: 'branch_admin', label: 'Branch admin', hint: 'Manage one branch and its team', icon: Building2 },
  { key: 'super_admin', label: 'Institute owner', hint: 'Manage all branches (super admin)', icon: Crown },
];

// Demo accounts exist only for the two seeded institutes
const DEMO = {
  'Demo Institute': { domain: 'careloop.com', owner: 'super@careloop.com', branches: [['khi', 'Karachi'], ['lhr', 'Lahore'], ['isb', 'Islamabad']] },
  'Sunrise Academy': { domain: 'sunrise.com', owner: 'super@sunrise.com', branches: [['main', 'Main campus']] },
};
const demoEmail = (demo, role, code) => {
  if (role === 'super_admin') return demo.owner;
  const local = role === 'customer' ? `customer1.${code}` : role === 'agent' ? `agent1.${code}` : `admin.${code}`;
  return `${local}@${demo.domain}`;
};

// What to tell someone who forgot their password
const FORGOT = {
  customer: 'Please visit your branch admin or your institute owner with your registered email, and ask them to reset your password.',
  agent: 'Please go to your institute owner (super admin) with your registered email and ask them to reset your password.',
  branch_admin: 'Please go to your institute owner (super admin) with your registered email and ask them to reset your password.',
  super_admin: 'Owner passwords cannot be reset inside the app yet. Please contact the Careloop team with the email you registered with.',
};

const initials = (name) => name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
const fade = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0 } };

function Crumbs({ org, role, goOrg, goRole }) {
  return (
    <div className="mb-5 flex flex-wrap items-center gap-1.5 text-xs font-semibold">
      <button onClick={goOrg} className="rounded-full bg-brand/10 px-3 py-1 text-brand hover:bg-brand/20">{org.name}</button>
      {role && <><ChevronRight size={12} className="text-stone-400" /><button onClick={goRole} className="rounded-full bg-stone-100 px-3 py-1 text-stone-600 hover:bg-stone-200">{role.label}</button></>}
    </div>
  );
}

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [orgs, setOrgs] = useState(null);
  const [org, setOrg] = useState(null);
  const [role, setRole] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);

  useEffect(() => { api.get('/organizations').then((r) => setOrgs(r.data)).catch(() => setOrgs([])); }, []);
  if (user) return <Navigate to="/" replace />;

  const chosen = ROLES.find((r) => r.key === role);
  const demo = org && DEMO[org.name];
  const reset = () => { setEmail(''); setPassword(''); setForgot(false); };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { await login(email, password, role, org._id); navigate('/'); }
    catch (err) { toast.error(errMsg(err)); }
    finally { setBusy(false); }
  };

  const step = !org ? 'org' : !role ? 'role' : 'form';
  const title = { org: 'Welcome to Careloop', role: `Sign in to ${org?.name}`, form: `Log in as ${chosen?.label}` }[step];
  const subtitle = { org: 'Choose your institute to continue', role: 'Choose how you use Careloop', form: org?.name }[step];

  const footer = (
    <p className="mt-5 text-center text-sm text-stone-500">
      New customer? <Link to="/register" className="font-semibold text-brand">Create an account</Link>
    </p>
  );

  return (
    <AuthShell title={title} subtitle={subtitle} footer={footer}>
      <AnimatePresence mode="wait">
        {step === 'org' && (
          <motion.div key="org" {...fade}>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-stone-400">Registered institutes</p>
            <div className="max-h-[22rem] space-y-3 overflow-y-auto pr-1">
              {orgs === null && [1, 2].map((i) => <div key={i} className="h-[72px] animate-pulse rounded-2xl bg-stone-200/80" />)}
              {orgs?.length === 0 && <p className="rounded-2xl bg-stone-50 p-4 text-sm text-stone-500">No institute is registered yet. Be the first one below.</p>}
              {orgs?.map((o, i) => (
                <motion.button key={o._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} onClick={() => setOrg(o)}
                  className="flex w-full items-center gap-4 rounded-2xl border border-stone-200 bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-brand hover:shadow-card">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-brand-light text-sm font-bold text-white">{initials(o.name)}</span>
                  <span className="min-w-0 flex-1"><b className="block truncate">{o.name}</b><span className="text-sm text-stone-500">Tap to sign in</span></span>
                  <ChevronRight size={18} className="text-stone-400" />
                </motion.button>
              ))}
            </div>
            <Link to="/register-institute" className="mt-4 flex items-center gap-4 rounded-2xl border-2 border-dashed border-stone-300 p-4 text-left transition hover:border-brand hover:bg-brand/5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-brand"><Plus size={20} /></span>
              <span><b className="block">Register your institute</b><span className="text-sm text-stone-500">Set up branches and your team</span></span>
            </Link>
          </motion.div>
        )}

        {step === 'role' && (
          <motion.div key="role" {...fade}>
            <button onClick={() => { setOrg(null); reset(); }} className="mb-4 flex items-center gap-1 text-sm text-stone-500 hover:text-brand"><ArrowLeft size={15} /> Change institute</button>
            <div className="grid gap-3">
              {ROLES.map(({ key, label, hint, icon: Icon }) => (
                <button key={key} onClick={() => setRole(key)}
                  className="flex items-center gap-4 rounded-2xl border border-stone-200 bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-brand hover:shadow-card">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand"><Icon size={20} /></span>
                  <span><b className="block">{label}</b><span className="text-sm text-stone-500">{hint}</span></span>
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {step === 'form' && (
          <motion.div key="form" {...fade}>
            <Crumbs org={org} role={chosen} goOrg={() => { setOrg(null); setRole(null); reset(); }} goRole={() => { setRole(null); reset(); }} />
            <form onSubmit={submit} className="space-y-4">
              <input className="input" type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} required />
              <input className="input" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              <button className="btn-primary w-full !py-3" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
            </form>

            <button onClick={() => setForgot(!forgot)} className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-brand"><KeyRound size={14} /> Forgot password?</button>
            <AnimatePresence>
              {forgot && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                  <div className="mt-2 flex gap-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">
                    <Info size={18} className="mt-0.5 shrink-0" />
                    <p>{FORGOT[role]}</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {demo && (
              <div className="mt-6 rounded-2xl border border-dashed border-stone-300 bg-stone-50/70 p-4">
                <p className="mb-3 text-xs font-semibold text-stone-500">Demo {chosen.label.toLowerCase()} account (password: Password123)</p>
                <div className="flex flex-wrap gap-2">
                  {(role === 'super_admin' ? [['', 'Fill in demo account']] : demo.branches).map(([code, label]) => (
                    <button key={code || 'owner'} type="button" onClick={() => { setEmail(demoEmail(demo, role, code)); setPassword('Password123'); }}
                      className="rounded-full border border-stone-300 bg-white px-3 py-1 text-sm transition hover:border-brand hover:text-brand">{label}</button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </AuthShell>
  );
}
