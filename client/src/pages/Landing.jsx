import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ShieldCheck, Timer, MessageSquare, BookOpen, Bell, Users, Check } from 'lucide-react';
import Logo from '../components/Logo.jsx';

// The six stages of a ticket are also the six bars of the Careloop logo
const STAGES = [
  { label: 'Raise', status: 'Open', line: 'Fatima raised “Projector not working in Room 4”.', sla: 'Due in 7h 58m' },
  { label: 'Assign', status: 'In progress', line: 'Assigned to Ahmed Raza at Karachi Central.', sla: 'Due in 7h 20m' },
  { label: 'Reply', status: 'In progress', line: 'Ahmed: “A technician is on the way.”', sla: 'Due in 6h 50m' },
  { label: 'Resolve', status: 'Resolved', line: 'Marked resolved. The projector was replaced.', sla: 'Resolved 3h 10m after raising' },
  { label: 'Close', status: 'Closed', line: 'Fatima confirmed the fix and closed the ticket.', sla: 'Deadline met' },
  { label: 'Rate', status: 'Closed', line: 'Rated 5 out of 5: “Quick and polite.”', sla: 'Deadline met' },
];
const STATUS_STYLE = { Open: 'bg-sky-50 text-sky-700 ring-sky-200', 'In progress': 'bg-amber-50 text-amber-700 ring-amber-200', Resolved: 'bg-emerald-50 text-emerald-700 ring-emerald-200', Closed: 'bg-stone-100 text-stone-600 ring-stone-200' };

function MiniRing({ stage, size = 44 }) {
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} aria-hidden="true">
      {STAGES.map((_, i) => (
        <span key={i} className="absolute left-1/2 top-1/2 rounded-md transition-all duration-500"
          style={{
            width: size * 0.12, height: size * 0.34, marginLeft: -size * 0.06, marginTop: -size * 0.17,
            background: i <= stage ? (i === 5 ? '#FF6B4A' : 'linear-gradient(180deg,#139A4F,#7ACB4B)') : '#DAD6C8',
            transform: `rotate(${i * 60}deg) translateY(-${size * 0.29}px)`,
          }} />
      ))}
    </div>
  );
}

// One looping story: a ticket moving through its six stages
function LifecycleDemo() {
  const [stage, setStage] = useState(0);
  const [still, setStill] = useState(false);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setStill(true); setStage(3); return; }
    const t = setInterval(() => setStage((s) => (s + 1) % STAGES.length), 2400);
    return () => clearInterval(t);
  }, []);

  const s = STAGES[stage];
  return (
    <div className="relative">
      <ol className="mb-4 flex flex-wrap gap-x-4 gap-y-1.5 text-sm" aria-label="Ticket stages">
        {STAGES.map((st, i) => (
          <li key={st.label} className={`flex items-center gap-1.5 transition ${i === stage ? 'font-semibold text-white' : i < stage ? 'text-brand-light' : 'text-white/40'}`}>
            {i < stage ? <Check size={13} /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
            {st.label}
          </li>
        ))}
      </ol>

      <div className="rounded-3xl bg-white p-5 text-ink shadow-[0_30px_80px_-30px_rgba(0,0,0,.6)] sm:p-6">
        <div className="flex items-center gap-4">
          <MiniRing stage={stage} />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-stone-500">KHI-0042 · Karachi Central</p>
            <p className="truncate font-display text-lg font-bold">Projector not working in Room 4</p>
          </div>
          <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset transition ${STATUS_STYLE[s.status]}`}>{s.status}</span>
        </div>

        <div className="mt-5 min-h-[56px] rounded-2xl bg-stone-50 p-4 text-sm text-stone-700" aria-live={still ? 'off' : 'polite'}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.p key={stage} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>{s.line}</motion.p>
          </AnimatePresence>
        </div>

        <div className="mt-4 flex items-center justify-between text-xs text-stone-500">
          <span className="flex items-center gap-1.5"><Timer size={14} className="text-brand" /> {s.sla}</span>
          <span className="rounded-full bg-orange-50 px-2 py-0.5 font-semibold text-orange-700 ring-1 ring-inset ring-orange-200">High priority</span>
        </div>
      </div>
    </div>
  );
}

const FEATURES = [
  [ShieldCheck, 'Private by branch', 'Customers see only their own tickets. Agents and branch admins see only their branch. The owner sees everything.'],
  [MessageSquare, 'A conversation on every ticket', 'Replies, internal notes for staff and photo or PDF attachments live together on the ticket.'],
  [Bell, 'Nobody is left waiting', 'A bell notification tells customers about replies and status changes, and tells staff about new and assigned tickets.'],
  [BookOpen, 'A help center that answers first', 'While a customer types a ticket, matching articles appear, so simple questions never become tickets.'],
  [Users, 'Teams without the setup pain', 'Add branches, create agents and branch admins, and reset a forgotten password from one page.'],
];
const PRIORITIES = [['Urgent', 4, 'bg-red-500'], ['High', 8, 'bg-orange-500'], ['Medium', 24, 'bg-amber-400'], ['Low', 48, 'bg-brand-light']];

const HOW = [
  ['Raise', 'A customer describes the problem. The category is suggested for them.'],
  ['Assign', 'An agent claims it, or an admin assigns it to someone.'],
  ['Reply', 'Customer and agent talk on the ticket. Everyone is notified.'],
  ['Resolve', 'The agent marks it resolved, inside or outside its deadline.'],
  ['Close', 'The customer confirms the fix and closes the ticket.'],
  ['Rate', 'A 1 to 5 rating feeds the agent and branch dashboards.'],
];

const ROLES = [
  ['Customers', 'Raise tickets, follow replies, attach photos, rate the help they got.'],
  ['Agents', 'Work the branch queue, claim tickets, reply fast and keep an eye on deadlines.'],
  ['Branch admins', 'Run one branch: assign tickets, manage agents, see that branch’s numbers.'],
  ['Institute owners', 'See every branch side by side: tickets, SLA compliance and satisfaction.'],
];

export default function Landing() {
  return (
    <div className="min-h-screen">
      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden text-white"
        style={{ background: 'radial-gradient(800px 500px at 100% 0%, rgba(122,203,75,.26), transparent 60%), radial-gradient(700px 500px at 0% 100%, rgba(255,107,74,.16), transparent 60%), linear-gradient(160deg,#0E1B15,#0A3B2A)' }}>
        <motion.div className="pointer-events-none absolute -right-40 -top-40 opacity-[0.09]" animate={{ rotate: 360 }} transition={{ duration: 90, repeat: Infinity, ease: 'linear' }}>
          <Logo size={620} text={false} />
        </motion.div>

        <header className="relative mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <Logo light />
          <nav className="flex items-center gap-1 sm:gap-2">
            <a href="#features" className="hidden rounded-lg px-3 py-2 text-sm text-stone-300 hover:text-white md:block">Features</a>
            <a href="#how" className="hidden rounded-lg px-3 py-2 text-sm text-stone-300 hover:text-white md:block">How it works</a>
            <Link to="/login" className="rounded-lg px-3 py-2 text-sm font-semibold text-white hover:bg-white/10">Log in</Link>
            <Link to="/register-institute" className="btn-primary !px-4 !py-2">Get started</Link>
          </nav>
        </header>

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-10 lg:grid-cols-[1.05fr_1fr] lg:pb-28 lg:pt-16">
          <div>
            <h1 className="text-4xl font-bold leading-[1.08] tracking-tight sm:text-6xl">
              Every ticket answered,<br /><span className="text-brand-light">on time, at every branch.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-stone-300">
              Careloop gives every branch of your institute one place to raise, track and close support tickets, with deadlines tracked for you and a dashboard that shows how each branch is doing.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link to="/register-institute" className="btn-primary !px-6 !py-3 text-base">Get started <ArrowRight size={17} /></Link>
              <Link to="/login" className="btn border border-white/20 !px-6 !py-3 text-base text-white hover:bg-white/10">Log in</Link>
            </div>
            <p className="mt-5 text-sm text-stone-400">Already part of an institute? Log in and pick yours from the list.</p>
          </div>
          <LifecycleDemo />
        </div>
      </section>

      {/* ---------- Features ---------- */}
      <section id="features" className="mx-auto max-w-6xl scroll-mt-4 px-5 py-20 sm:py-28">
        <div className="grid gap-14 lg:grid-cols-[1fr_1.15fr]">
          <div className="lg:sticky lg:top-10 lg:self-start">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Built for institutes with more than one branch.</h2>
            <p className="mt-4 max-w-md text-stone-600">Support tickets get lost between campuses, inboxes and WhatsApp groups. Careloop puts them in one place with clear owners and clear deadlines.</p>

            <div className="card mt-8 max-w-md">
              <p className="flex items-center gap-2 font-semibold"><Timer size={18} className="text-brand" /> A deadline for every priority</p>
              <p className="mb-4 mt-1 text-sm text-stone-500">Each ticket gets its target the moment it’s raised.</p>
              <div className="space-y-3">
                {PRIORITIES.map(([name, hours, color]) => (
                  <div key={name} className="flex items-center gap-3 text-sm">
                    <span className="w-14 font-medium">{name}</span>
                    <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-stone-100"><span className={`block h-full rounded-full ${color}`} style={{ width: `${(hours / 48) * 100}%` }} /></span>
                    <span className="w-12 text-right text-stone-500">{hours}h</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <ul className="divide-y divide-stone-200/80">
            {FEATURES.map(([Icon, title, text]) => (
              <li key={title} className="flex gap-5 py-6 first:pt-0">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand"><Icon size={20} /></span>
                <div><h3 className="text-lg font-bold">{title}</h3><p className="mt-1 text-stone-600">{text}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section id="how" className="scroll-mt-4 border-y border-stone-200/70 bg-white/60 py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">From a complaint to a rating, in six steps.</h2>
          <ol className="mt-12 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-6">
            {HOW.map(([title, text], i) => (
              <li key={title}>
                <span className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold text-white ${i === 5 ? 'bg-brand-coral' : 'bg-brand'}`}>{i + 1}</span>
                <h3 className="mt-3 font-bold">{title}</h3>
                <p className="mt-1 text-sm text-stone-600">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- Roles ---------- */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:py-28">
        <h2 className="max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">One platform, four ways to use it.</h2>
        <dl className="mt-10 grid gap-x-12 sm:grid-cols-2">
          {ROLES.map(([role, text]) => (
            <div key={role} className="border-t border-stone-300/70 py-6">
              <dt className="text-lg font-bold">{role}</dt>
              <dd className="mt-1 text-stone-600">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ---------- Call to action ---------- */}
      <section className="mx-auto max-w-6xl px-5 pb-20">
        <div className="relative overflow-hidden rounded-3xl p-8 text-white sm:p-14"
          style={{ background: 'radial-gradient(600px 400px at 100% 0%, rgba(122,203,75,.3), transparent 60%), linear-gradient(160deg,#0E1B15,#0A3B2A)' }}>
          <h2 className="max-w-xl text-3xl font-bold tracking-tight sm:text-4xl">Give every branch a help desk that keeps its word.</h2>
          <p className="mt-4 max-w-lg text-stone-300">Register your institute, add your branches and invite your team. Customers sign up by choosing your institute and branch.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/register-institute" className="btn-primary !px-6 !py-3 text-base">Register your institute <ArrowRight size={17} /></Link>
            <Link to="/login" className="btn border border-white/20 !px-6 !py-3 text-base text-white hover:bg-white/10">Log in</Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-stone-200/70">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-stone-500">
          <Logo size={28} />
          <p>Careloop · Multi-branch support platform</p>
          <p className="flex gap-4">
            <Link to="/login" className="hover:text-brand">Log in</Link>
            <Link to="/register" className="hover:text-brand">Create a customer account</Link>
          </p>
        </div>
      </footer>
    </div>
  );
}
