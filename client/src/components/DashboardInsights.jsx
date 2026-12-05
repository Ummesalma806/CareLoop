import { useEffect, useState } from 'react';
import api from '../lib/api.js';

const RANGES = [[7, 'Last 7 days'], [14, '14 days'], [30, '30 days']];
const INK = 'var(--chart-ink, #0E1B15)';
const GREEN = '#0D7F55';

// ---- SLA compliance ring ----
function SlaCard({ sla }) {
  const pct = sla?.percent;
  const tone = pct == null ? '#CFCABD' : pct >= 90 ? GREEN : pct >= 70 ? '#D99A00' : '#D64545';
  const R = 52;
  const C = 2 * Math.PI * R;
  return (
    <div className="card flex flex-col">
      <h2 className="font-bold">SLA compliance</h2>
      <p className="text-sm text-stone-500">Tickets that met their deadline</p>
      <div className="my-5 flex items-center gap-5">
        <svg viewBox="0 0 130 130" className="h-32 w-32 shrink-0 -rotate-90" role="img" aria-label={pct == null ? 'No SLA data yet' : `${pct} percent of tickets met their deadline`}>
          <circle cx="65" cy="65" r={R} fill="none" stroke="var(--chart-track, #EAE6DA)" strokeWidth="12" />
          {pct != null && <circle cx="65" cy="65" r={R} fill="none" stroke={tone} strokeWidth="12" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} style={{ transition: 'stroke-dashoffset .8s ease' }} />}
          <text x="65" y="65" textAnchor="middle" dominantBaseline="central" transform="rotate(90 65 65)" fontFamily="Sora, sans-serif" fontWeight="700" fontSize="28" fill={INK}>{pct == null ? '—' : `${pct}%`}</text>
        </svg>
        <div className="text-sm text-stone-600">
          {pct == null ? (
            <p>No tickets have reached their deadline yet. This fills in as tickets are resolved.</p>
          ) : (
            <>
              <p><b className="text-ink">{sla.considered - sla.missed}</b> of <b className="text-ink">{sla.considered}</b> tickets were answered on time.</p>
              <p className="mt-1 text-stone-500">{sla.missed} missed the deadline. Last {sla.windowDays} days.</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ---- Tickets per day: created vs resolved ----
const W = 640, H = 230, PAD = { l: 34, r: 14, t: 14, b: 28 };

function TrendChart({ trend, days }) {
  const [hover, setHover] = useState(null);
  const n = trend.length;
  const maxVal = Math.max(1, ...trend.flatMap((d) => [d.created, d.resolved]));
  const step = maxVal <= 4 ? 1 : Math.ceil(maxVal / 4);
  const top = step * Math.ceil(maxVal / step);
  const x = (i) => PAD.l + (i / Math.max(1, n - 1)) * (W - PAD.l - PAD.r);
  const y = (v) => H - PAD.b - (v / top) * (H - PAD.t - PAD.b);
  const line = (key) => trend.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(d[key]).toFixed(1)}`).join(' ');
  const area = `${line('resolved')} L${x(n - 1)} ${y(0)} L${x(0)} ${y(0)} Z`;
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step);
  const label = (date) => {
    const d = new Date(`${date}T00:00:00`);
    return days <= 7 ? d.toLocaleDateString('en-GB', { weekday: 'short' }) : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  };
  const every = days <= 7 ? 1 : days <= 14 ? 2 : 5;

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    setHover(Math.min(n - 1, Math.max(0, Math.round(((px - PAD.l) / (W - PAD.l - PAD.r)) * (n - 1)))));
  };
  const h = hover == null ? null : trend[hover];

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" onMouseMove={onMove} onMouseLeave={() => setHover(null)} role="img" aria-label="Tickets created and resolved per day">
        <defs>
          <linearGradient id="resolvedFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={GREEN} stopOpacity="0.22" />
            <stop offset="100%" stopColor={GREEN} stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke="var(--chart-grid, #E7E3D6)" strokeDasharray={t === 0 ? '0' : '3 4'} />
            <text x={PAD.l - 8} y={y(t)} textAnchor="end" dominantBaseline="central" fontSize="11" fill="#8A8F86">{t}</text>
          </g>
        ))}
        {trend.map((d, i) => i % every === 0 && (
          <text key={d.date} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="#8A8F86">{label(d.date)}</text>
        ))}
        <path d={area} fill="url(#resolvedFill)" />
        <path d={line('created')} fill="none" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
        <path d={line('resolved')} fill="none" stroke={GREEN} strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" />
        {h && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={H - PAD.b} stroke="var(--chart-hover, #B9B4A3)" />
            <circle cx={x(hover)} cy={y(h.created)} r="4.5" fill="var(--chart-surface, #fff)" stroke={INK} strokeWidth="2" />
            <circle cx={x(hover)} cy={y(h.resolved)} r="4.5" fill="var(--chart-surface, #fff)" stroke={GREEN} strokeWidth="2" />
          </g>
        )}
      </svg>
      {h && (
        <div className="pointer-events-none absolute top-2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs shadow-card"
          style={{ left: `${(x(hover) / W) * 100}%`, transform: `translateX(${hover > n / 2 ? '-110%' : '10%'})` }}>
          <p className="mb-1 font-semibold">{new Date(`${h.date}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</p>
          <p className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: INK }} /> Created {h.created}</p>
          <p className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: GREEN }} /> Resolved {h.resolved}</p>
        </div>
      )}
    </div>
  );
}

// Drop <DashboardInsights /> anywhere on the admin dashboard. It loads its own data.
export default function DashboardInsights() {
  const [days, setDays] = useState(7);
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    setFailed(false);
    api.get('/admin/trend', { params: { days } })
      .then((r) => { if (live) setData(r.data); })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [days]);

  const empty = data && data.totals.created === 0 && data.totals.resolved === 0;

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.9fr]">
      {data ? <SlaCard sla={data.sla} /> : <div className="card h-56 animate-pulse bg-stone-100" />}
      <div className="card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-bold">Tickets per day</h2>
            <p className="text-sm text-stone-500">
              {data ? <><b className="text-ink">{data.totals.created}</b> created · <b className="text-brand-dark">{data.totals.resolved}</b> resolved</> : 'Loading…'}
            </p>
          </div>
          <div className="flex gap-1 rounded-full bg-stone-100 p-1">
            {RANGES.map(([d, label]) => (
              <button key={d} onClick={() => setDays(d)} className={`rounded-full px-3 py-1 text-xs font-semibold transition ${days === d ? 'bg-white text-ink shadow-card' : 'text-stone-500 hover:text-ink'}`}>{label}</button>
            ))}
          </div>
        </div>
        <div className="mt-4 flex gap-4 text-xs text-stone-600">
          <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded" style={{ background: INK }} /> Created</span>
          <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded" style={{ background: GREEN }} /> Resolved</span>
        </div>
        <div className="mt-2">
          {failed && <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">Couldn’t load the trend. Refresh the page to try again.</p>}
          {!failed && !data && <div className="h-52 animate-pulse rounded-xl bg-stone-100" />}
          {data && empty && <p className="rounded-xl bg-stone-50 p-6 text-center text-sm text-stone-500">No tickets in this period yet. The chart fills in as customers raise tickets.</p>}
          {data && !empty && <TrendChart trend={data.trend} days={data.days} />}
        </div>
      </div>
    </div>
  );
}
