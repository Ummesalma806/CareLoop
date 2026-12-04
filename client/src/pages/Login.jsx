import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Headphones, Building2, Crown, ArrowLeft, ChevronRight, Search, Plus, Eye, EyeOff, KeyRound } from 'lucide-react';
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

// Demo accounts are offered only for the two seeded institutes (matched by name)
const DEMO_SETS = [
  { match: /sun\s?rise/i, domain: 'sunrise.com', owner: 'super@sunrise.com', branches: [['main', 'Main branch']] },
  { match: /demo/i, domain: 'careloop.com', owner: 'super@careloop.com', branches: [['khi', 'Karachi'], ['lhr', 'Lahore'], ['isb', 'Islamabad']] },
];
const demoEmail = (set, role, code) => {
  if (role === 'super_admin') return set.owner;
  const local = role === 'customer' ? `customer1.${code}` : role === 'agent' ? `agent1.${code}` : `admin.${code}`;
  return `${local}@${set.domain}`;
};

// Each institute gets a stable avatar colour taken from the brand palette
const AVATARS = ['from-brand to-brand-light', 'from-ink to-brand-dark', 'from-brand-coral to-amber-400', 'from-brand-dark to-teal-500'];
const avatarOf = (name) => AVATARS[[...name].reduce((n, ch) => n + ch.charCodeAt(0), 0) % AVATARS.length];
const initials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

function Avatar({ name, logo, size = 'h-11 w-11 text-sm' }) {
  if (logo) return <img src={logo} alt="" className={`shrink-0 rounded-xl border border-stone-200 bg-white object-contain ${size}`} />;
  return <span className={`flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br font-display font-bold text-white ${size} ${avatarOf(name)}`}>{initials(name)}</span>;
}

// Shows the institute chosen in step 1, with a way to go back
function OrgChip({ org, onChange }) {
  return (
    <div className="mb-5 flex items-center gap-3 rounded-2xl border border-stone-200 bg-white/80 p-2.5 pr-3">
      <Avatar name={org.name} logo={org.logo?.url} size="h-9 w-9 text-xs" />
      <b className="min-w-0 flex-1 truncate">{org.name}</b>
      <button type="button" onClick={onChange} className="text-sm font-semibold text-brand hover:underline">Change</button>
    </div>
  );
}

// Owner only: a 6-digit code is emailed, then the owner picks a new password
function OwnerReset({ org, initialEmail, onDone }) {
  const [step, setStep] = useState('email'); // 'email' then 'code'
  const [email, setEmail] = useState(initialEmail || '');
  const [otp, setOtp] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);

  const sendCode = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { const r = await api.post('/auth/forgot-password', { email, organization: org._id }); toast.success(r.data.message); setStep('code'); }
    catch (err) { toast.error(errMsg(err)); }
    finally { setBusy(false); }
  };
  const reset = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { const r = await api.post('/auth/reset-password', { email, organization: org._id, otp, password: pw }); toast.success(r.data.message); onDone(email); }
    catch (err) { toast.error(errMsg(err)); }
    finally { setBusy(false); }
  };

  return step === 'email' ? (
    <form onSubmit={sendCode} className="space-y-3">
      <p className="text-sm text-stone-600">Enter the email of the <b>{org.name}</b> owner account. We’ll send a 6-digit code to it.</p>
      <input className="input" type="email" placeholder="Owner email address" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <button className="btn-primary w-full" disabled={busy}>{busy ? 'Sending…' : 'Send code'}</button>
    </form>
  ) : (
    <form onSubmit={reset} className="space-y-3">
      <p className="text-sm text-stone-600">Enter the code sent to <b>{email}</b> and choose a new password. The code works for 10 minutes.</p>
      <input className="input text-center text-lg tracking-[0.5em]" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} required />
      <input className="input" type="password" placeholder="New password (min 6 characters)" value={pw} onChange={(e) => setPw(e.target.value)} required minLength={6} />
      <button className="btn-primary w-full" disabled={busy || otp.length !== 6}>{busy ? 'Saving…' : 'Set new password'}</button>
      <button type="button" className="w-full text-sm font-semibold text-stone-500 hover:text-brand" onClick={() => setStep('email')}>Didn’t get it? Send a new code</button>
    </form>
  );
}

function ForgotPassword({ role, org, email, onReset }) {
  const [open, setOpen] = useState(false);
  if (role === 'customer') return null;
  const isOwner = role === 'super_admin';
  return (
    <div className="mt-4">
      <button type="button" onClick={() => setOpen(!open)} className="text-sm font-semibold text-stone-500 hover:text-brand">Forgot password?</button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="p-1">
              {isOwner ? (
                <div className="mt-2 rounded-2xl border border-stone-200 bg-white/80 p-4">
                  <OwnerReset org={org} initialEmail={email} onDone={(em) => { setOpen(false); onReset(em); }} />
                </div>
              ) : (
                <div className="mt-2 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-sm text-amber-900">
                  <KeyRound size={18} className="mt-0.5 shrink-0" />
                  <p>Passwords are reset by your institute owner (super admin). Take your registered email to the owner of <b>{org.name}</b> and ask for a new temporary password, then log in with it here.</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [orgs, setOrgs] = useState(null); // null = still loading
  const [loadFailed, setLoadFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [org, setOrg] = useState(null);
  const [role, setRole] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  // Every registered institute appears here automatically, including new ones
  useEffect(() => {
    api.get('/organizations').then((r) => setOrgs(r.data)).catch(() => { setOrgs([]); setLoadFailed(true); });
  }, []);

  if (user) return <Navigate to="/" replace />;

  const chosen = ROLES.find((r) => r.key === role);
  const demo = org && DEMO_SETS.find((d) => d.match.test(org.name));
  const shown = (orgs || []).filter((o) => o.name.toLowerCase().includes(query.trim().toLowerCase()));

  const pickOrg = (o) => { setOrg(o); setRole(null); setEmail(''); setPassword(''); };
  const backToRoles = () => { setRole(null); setEmail(''); setPassword(''); setShow(false); };
  const backToOrgs = () => { setOrg(null); backToRoles(); setQuery(''); };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { await login(email, password, role, org._id); navigate('/'); }
    catch (err) { toast.error(errMsg(err)); }
    finally { setBusy(false); }
  };

  const title = !org ? 'Choose your institute' : !chosen ? 'How do you want to sign in?' : `Log in as ${chosen.label}`;
  const subtitle = !org ? 'Pick the institute you belong to' : !chosen ? 'Choose your role to continue' : 'Enter your account details';

  const footer = (
    <p className="mt-5 text-center text-sm text-stone-500">
      New customer? <Link to="/register" className="font-semibold text-brand">Create an account</Link>
    </p>
  );

  return (
    <AuthShell title={title} subtitle={subtitle} footer={footer}>
      <AnimatePresence mode="wait">
        {!org ? (
          <motion.div key="orgs" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {orgs && orgs.length > 6 && (
              <div className="relative mb-3">
                <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                <input className="input !pl-10" placeholder="Search institutes" value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>
            )}
            <div className="max-h-[22rem] space-y-2.5 overflow-y-auto pr-1">
              {orgs === null && [0, 1, 2].map((i) => <div key={i} className="h-[68px] animate-pulse rounded-2xl bg-stone-200/60" />)}
              {orgs !== null && loadFailed && <p className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">Couldn’t load the institutes. Check your connection and refresh the page.</p>}
              {orgs !== null && !loadFailed && orgs.length === 0 && <p className="rounded-2xl bg-stone-100 p-4 text-sm text-stone-600">No institutes are registered yet. Register yours to get started.</p>}
              {shown.map((o) => (
                <button key={o._id} onClick={() => pickOrg(o)}
                  className="group flex w-full items-center gap-4 rounded-2xl border border-stone-200 bg-white p-3.5 text-left transition hover:-translate-y-0.5 hover:border-brand hover:shadow-card focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand">
                  <Avatar name={o.name} logo={o.logo?.url} />
                  <b className="min-w-0 flex-1 truncate">{o.name}</b>
                  <ChevronRight size={18} className="text-stone-400 transition group-hover:translate-x-0.5 group-hover:text-brand" />
                </button>
              ))}
              {orgs && orgs.length > 0 && shown.length === 0 && <p className="py-4 text-center text-sm text-stone-500">No institute matches “{query}”.</p>}
            </div>
            <Link to="/register-institute"
              className="mt-3 flex items-center gap-4 rounded-2xl border border-dashed border-brand/50 bg-brand/5 p-3.5 transition hover:border-brand hover:bg-brand/10">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-brand shadow-card"><Plus size={20} /></span>
              <span><b className="block text-brand-dark">Register your institute</b><span className="text-sm text-stone-500">Set up branches, a team and a help desk</span></span>
            </Link>
          </motion.div>
        ) : !chosen ? (
          <motion.div key="roles" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <OrgChip org={org} onChange={backToOrgs} />
            <div className="grid gap-3">
              {ROLES.map(({ key, label, hint, icon: Icon }) => (
                <button key={key} onClick={() => setRole(key)}
                  className="flex items-center gap-4 rounded-2xl border border-stone-200 bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-brand hover:shadow-card focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand"><Icon size={20} /></span>
                  <span><b className="block">{label}</b><span className="text-sm text-stone-500">{hint}</span></span>
                </button>
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.div key="form" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <OrgChip org={org} onChange={backToOrgs} />
            <button type="button" onClick={backToRoles} className="mb-4 flex items-center gap-1 text-sm text-stone-500 hover:text-brand"><ArrowLeft size={15} /> Change role</button>
            <form onSubmit={submit} className="space-y-4">
              <input className="input" type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} required />
              <div className="relative">
                <input className="input !pr-11" type={show ? 'text' : 'password'} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-brand">
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <button className="btn-primary w-full !py-3" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
            </form>

            <ForgotPassword role={role} org={org} email={email} onReset={(em) => { setEmail(em); setPassword(''); }} />

            {demo && (
              <div className="mt-6 rounded-2xl border border-dashed border-stone-300 bg-stone-50/70 p-4">
                <p className="mb-3 text-xs font-semibold text-stone-500">Try a demo {chosen.label.toLowerCase()} account (password: Password123)</p>
                <div className="flex flex-wrap gap-2">
                  {(role === 'super_admin' ? [[null, 'Use demo owner login']] : demo.branches).map(([code, label]) => {
                    const value = demoEmail(demo, role, code);
                    return (
                      <button key={label} type="button" onClick={() => { setEmail(value); setPassword('Password123'); }}
                        className={`rounded-full border px-3 py-1 text-sm transition hover:border-brand hover:text-brand ${email === value ? 'border-brand bg-white text-brand' : 'border-stone-300 bg-white'}`}>
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </AuthShell>
  );
}
