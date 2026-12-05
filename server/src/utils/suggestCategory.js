// Keyword-based category suggestion (no AI). Keys are the default category names from utils/defaults.js.
// English and common Roman Urdu words are both matched. Add your own words freely.
const RULES = {
  'Technical Issue': ['wifi', 'wi-fi', 'internet', 'network', 'portal', 'website', 'app', 'software', 'login', 'log in', 'password', 'computer', 'laptop', 'projector', 'printer', 'screen', 'error', 'crash', 'bug', 'not working', 'slow', 'email', 'server', 'system', 'link', 'zoom', 'lms', 'net'],
  'Billing & Fees': ['fee', 'fees', 'payment', 'paid', 'pay', 'invoice', 'receipt', 'refund', 'challan', 'charge', 'charged', 'scholarship', 'installment', 'instalment', 'dues', 'bill', 'discount', 'bank', 'voucher', 'paisay', 'paise', 'raqam', 'wapsi'],
  Facilities: ['classroom', 'room', 'ac', 'air conditioner', 'fan', 'light', 'lights', 'washroom', 'toilet', 'clean', 'cleaning', 'dirty', 'maintenance', 'water', 'chair', 'chairs', 'desk', 'library', 'canteen', 'cafeteria', 'parking', 'lab', 'building', 'leak', 'heater', 'generator', 'electricity', 'lift', 'elevator', 'safai', 'pani', 'bijli', 'kamra'],
  'Staff & Conduct': ['teacher', 'teachers', 'instructor', 'staff', 'rude', 'behavior', 'behaviour', 'misbehave', 'misbehaved', 'harass', 'harassment', 'bully', 'bullying', 'biased', 'unfair', 'discrimination', 'insult', 'shouted', 'complaint against', 'unprofessional', 'ustad', 'badtameezi', 'ravaiya'],
};

const esc = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const COMPILED = Object.entries(RULES).map(([name, words]) => [name, words.map((w) => new RegExp(`(?:^|[^a-z0-9])${esc(w)}(?:$|[^a-z0-9])`))]);

// The subject counts double: it is usually the clearest sentence
function scores(subject = '', description = '') {
  const subj = ` ${subject.toLowerCase()} `;
  const body = ` ${description.toLowerCase()} `;
  const out = {};
  for (const [name, regexes] of COMPILED) {
    out[name] = regexes.reduce((n, re) => n + (re.test(subj) ? 2 : 0) + (re.test(body) ? 1 : 0), 0);
  }
  return out;
}

// categories: documents with { _id, name }. Returns the best match, or the fallback (General Inquiry) when allowed.
export function pickCategory(subject, description, categories, { fallback = false } = {}) {
  const s = scores(subject, description);
  let best = null;
  let top = 0;
  for (const c of categories) {
    if ((s[c.name] || 0) > top) { top = s[c.name]; best = c; }
  }
  if (best) return best;
  return fallback ? categories.find((c) => c.name === 'General Inquiry') || categories[0] || null : null;
}
