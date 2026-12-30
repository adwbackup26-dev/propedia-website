// InstantFlow rules that need no screen: dates, money, sorting, habits and reading old backups.
import { cleanPhone } from '../../lib/phone.js';

export const OWNER = 'adwpande@gmail.com';

/* ── Dates (always "2026-12-30" text, in the phone's own time zone) ── */
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const toDate = s => new Date(`${s}T12:00:00`);
export const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return iso(d); };
export const addMonths = (s, n) => { const d = toDate(`${s.slice(0, 7)}-01`); d.setMonth(d.getMonth() + n); return iso(d); };
export const weekStart = s => { const g = toDate(s).getDay(); return addDays(s, g === 0 ? -6 : 1 - g); };
export const monthStart = s => `${s.slice(0, 7)}-01`;
export const weekDays = ws => Array.from({ length: 7 }, (_, i) => addDays(ws, i));
export const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
const f = (s, o) => toDate(s).toLocaleDateString('en-CA', o);
export const longDay = s => f(s, { weekday: 'long', month: 'long', day: 'numeric' });
export const shortDay = s => f(s, { weekday: 'short', month: 'short', day: 'numeric' }).replace(/\./g, '');
export const monthDay = s => f(s, { month: 'long', day: 'numeric' });
export const monthName = s => f(s, { month: 'long', year: 'numeric' });
export const dow = s => f(s, { weekday: 'short' }).replace('.', '');
export const dayNum = s => Number(s.slice(8));
export const fullDate = s => (s ? f(s, { month: 'long', day: 'numeric', year: 'numeric' }) : '');
export const isDay = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
/** Today, tomorrow, 2 days late, Sat Jan 2 */
export function whenText(s, today) {
  const n = daysBetween(today, s);
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n < 0) return n === -1 ? '1 day late' : `${-n} days late`;
  return shortDay(s);
}
export function time12(t) {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'pm' : 'am'}`;
}
export function ago(isoStr) {
  const m = Math.floor((Date.now() - new Date(isoStr)) / 6e4);
  if (!(m >= 0)) return '';
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  if (m < 1440) return `${Math.floor(m / 60)} h ago`;
  const d = Math.floor(m / 1440);
  return d === 1 ? '1 day ago' : `${d} days ago`;
}

/* ── Leads ── */
export const TYPES = [['lease', 'Lease'], ['buy', 'Buy'], ['sell', 'Sell'], ['landlord', 'Landlord']];
export const typeName = t => TYPES.find(x => x[0] === t)?.[1] || 'No type';
export const STAGES = [['new', 'New'], ['contacted', 'Contacted'], ['showing', 'Showing'], ['offer', 'Offer'], ['closed', 'Closed']];
export const stageName = s => (s === 'lost' ? 'Lost' : STAGES.find(x => x[0] === s)?.[1] || 'New');
export const isActive = l => l.stage !== 'closed' && l.stage !== 'lost';
export const isRental = l => l.type === 'lease' || l.type === 'landlord';
export const SOURCES = ['Propedia', 'Facebook Marketplace', 'Instagram', 'TikTok', 'YouTube', 'Referral', 'Past client', 'Open house', 'Other'];

export const money = n => `$${Number(n).toLocaleString('en-CA', { minimumFractionDigits: Number(n) % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
export const num = v => { const n = Number(String(v ?? '').replace(/[^0-9.]/g, '')); return n > 0 ? n : 0; };
export function budgetText(l) {
  const a = num(l.budgetMin), b = num(l.budget);
  const t = a && b && a !== b ? `${money(a)} to ${money(b)}` : a || b ? money(b || a) : '';
  return t && isRental(l) ? `${t} a month` : t;
}
export const needsText = l => [budgetText(l), l.beds && `${l.beds} bed`, l.baths && `${l.baths} bath`, l.area, l.needs].filter(Boolean).join(', ');

/** His side of the deal is half a month's rent, or 2.5% on sales. He keeps 90% of that and the brokerage 10%. HST is on top. All three can be changed in Settings. */
export const RATES = { rent: 50, sale: 2.5, split: 90 };
export function commission(l, rates = RATES) {
  const amount = l.stage === 'closed' ? num(l.closedAmount) || num(l.budget) : num(l.budget) || num(l.budgetMin);
  if (!amount || !l.type) return 0;
  return Math.round(amount * (isRental(l) ? rates.rent : rates.sale) * rates.split / 100) / 100;
}

/** Late first, then by follow-up day, then leads with no next step; stars on top of each group. */
export function sortLeads(list, today) {
  const rank = l => (l.stage === 'new' ? 0 : l.nextDate ? (l.nextDate <= today ? 1 : 2) : 3);
  return [...list].sort((a, b) => (!!b.starred - !!a.starred) || rank(a) - rank(b)
    || (a.nextDate || '').localeCompare(b.nextDate || '') || (b.createdAt || '').localeCompare(a.createdAt || ''));
}
export const digits = v => String(v || '').replace(/\D/g, '').slice(-10);
export function findSame(leads, { id, phone, email }) {
  const p = digits(phone), e = (email || '').trim().toLowerCase();
  return leads.find(l => l.id !== id && ((p.length >= 7 && digits(l.phone) === p) || (e && (l.email || '').toLowerCase() === e)));
}
export function search(leads, q) {
  const t = q.trim().toLowerCase(), d = t.replace(/\D/g, '');
  if (!t) return leads;
  return leads.filter(l => [l.name, l.email, l.area, l.needs, l.notes, l.closedAddress, l.source].some(v => (v || '').toLowerCase().includes(t))
    || (d.length >= 3 && /^[\d\s()+-]+$/.test(t) && String(l.phone || '').replace(/\D/g, '').includes(d)));
}
export function contactLinks(l) {
  const c = cleanPhone(l.phone), raw = String(l.phone || '').replace(/[^\d+]/g, '');
  const tel = c ? (c.startsWith('+') ? c : `+1${c.replace(/-/g, '')}`) : raw;
  return {
    call: tel && `tel:${tel}`, text: tel && `sms:${tel}`,
    whatsapp: c && `https://wa.me/${tel.replace('+', '')}`,
    email: l.email && `mailto:${l.email}`,
  };
}

/* ── Calendar ── */
export const importance = v => (v === 'high' || v === 'low' ? v : 'normal');
export const isTask = e => e.type !== 'showing';
/** Unfinished to-dos follow him to today. Showings stay on their own day, so the record stays true. */
export function dayOf(e, today) {
  if (e.scope === 'week') return !e.done && e.date < weekStart(today) ? weekStart(today) : e.date;
  if (e.scope === 'month') return !e.done && e.date < monthStart(today) ? monthStart(today) : e.date;
  return isTask(e) && !e.done && e.date < today ? today : e.date;
}
const byOrder = (a, b) => (a.order || 0) - (b.order || 0) || (a.createdAt || '').localeCompare(b.createdAt || '');
export function dayItems(events, day, today) {
  const on = events.filter(e => (e.scope || 'day') === 'day' && dayOf(e, today) === day);
  // A to-do that slid over from an earlier day has lost its time slot
  const timed = on.filter(e => e.time && dayOf(e, today) === e.date).sort((a, b) => a.time.localeCompare(b.time) || byOrder(a, b));
  return { timed, todo: on.filter(e => !timed.includes(e)).sort(byOrder) };
}
export const goals = (events, scope, start, today) => events.filter(e => e.scope === scope && dayOf(e, today) === start).sort(byOrder);
/** Past showings he has not answered "Did it happen?" for */
export const openShowings = (events, today, now) => events.filter(e => e.type === 'showing' && !e.done && !e.cancelled && (e.date < today || (e.date === today && e.time && e.time < now)))
  .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
/** New "order" number that puts an item at place i of a list */
export function orderAt(list, i) {
  const a = list[i - 1]?.order, b = list[i]?.order;
  if (a === undefined && b === undefined) return 0;
  if (a === undefined) return b - 1000;
  if (b === undefined) return a + 1000;
  return (a + b) / 2;
}

/* ── Habits (the Streak page) ── */
export const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const usualHabits = today => [['h-wake', 'Wake up', '6 am', false], ['h-gym', 'Gym', '6:30 to 7:30 am', false], ['h-ready', 'Getting ready', '7:30 to 8:30 am', false], ['h-prospect', 'Prospecting', '9 to 11 am', true], ['h-social', 'Post on social media', '11 am', false], ['h-iteration', 'Iteration Inc', '11 am to 3 pm', true], ['h-showings', 'Showings', '3 to 8 pm', true]]
  .map(([id, name, time, skipOnShoot]) => ({ id, name, time, skipOnShoot, createdOn: today, archivedOn: '' }));
const active = (h, d) => d >= (h.createdOn || '0000') && (!h.archivedOn || d < h.archivedOn);
export const shootIdx = (st, ws) => st.weekShoot?.[ws] ?? st.shootDay ?? 0;
/** off, rest (shoot day), done, miss, none (today, not ticked yet), future */
export function cell(st, marks, h, d, today) {
  if (!active(h, d)) return 'off';
  if (h.skipOnShoot && (toDate(d).getDay() + 6) % 7 === shootIdx(st, weekStart(d))) return 'rest';
  const m = marks[d]?.[h.id];
  if (m === 'done' || m === 'miss') return m;
  return d < today ? 'miss' : d === today ? 'none' : 'future';
}
export function weekScore(st, marks, ws, today) {
  let done = 0, total = 0;
  for (const h of st.habits) for (const d of weekDays(ws)) {
    const c = cell(st, marks, h, d, today);
    if (c === 'done') { done++; total++; } else if (c === 'miss') total++;
  }
  return { done, total, pct: total ? Math.round(100 * done / total) : null };
}
export function streaks(st, marks, h, today) {
  let best = 0, run = 0, cur = 0;
  const start = h.createdOn && h.createdOn > addDays(today, -800) ? h.createdOn : addDays(today, -800);
  const list = Array.from({ length: Math.max(0, daysBetween(start, today) + 1) }, (_, i) => cell(st, marks, h, addDays(start, i), today));
  for (const c of list) { if (c === 'done') best = Math.max(best, ++run); else if (c === 'miss') run = 0; }
  for (const c of list.reverse()) { if (c === 'done') cur++; else if (c === 'miss') break; }
  return { cur, best };
}
export const habitsOn = (st, marks, d, today) => (st?.habits || []).map(h => ({ h, c: cell(st, marks, h, d, today) })).filter(x => x.c !== 'off');

/* ── Backups ── */
const str = v => (v === undefined || v === null ? '' : String(v));
/** Reads a backup from the old Claude app or from this one. Throws when the file holds no records. */
export function readBackup(text, now = new Date().toISOString()) {
  let d;
  try { d = JSON.parse(text); } catch { throw new Error('This is not a backup file. It should end in .json.'); }
  if (Array.isArray(d)) d = { leads: d };
  if (!d || typeof d !== 'object' || !(Array.isArray(d.leads) || Array.isArray(d.events) || d.streak)) throw new Error('This file has no leads, calendar items or habits in it.');
  const okId = x => x && typeof x === 'object' && x.id && !String(x.id).includes('/');
  const fresh = d.app === 'instantflow-2';
  const leads = (d.leads || []).filter(okId).map(l => (fresh ? l : oldLead(l, now)));
  const events = (d.events || []).filter(okId).map(e => (fresh ? e : oldEvent(e, now)));
  const { marks: inner, ...st } = d.streak || {};
  return { leads, events, streak: Array.isArray(st.habits) ? st : null, marks: d.marks || inner || {}, settings: fresh ? d.settings || null : null, emails: fresh ? d.emails || null : null };
}
function oldLead(l, now) {
  const stage = l.status === 'closed' ? 'closed' : l.status === 'dead' ? 'lost' : 'contacted';
  const move = str(l.movingDate);
  return {
    id: String(l.id), name: str(l.name), phone: str(l.phone), email: str(l.email), type: { rent: 'lease', buy: 'buy' }[l.dealType] || '',
    stage, budget: num(l.amount) || '', needs: str(l.requirements), moveDate: isDay(move) ? move : '',
    notes: [str(l.notes), move && !isDay(move) && `Move date: ${move}`].filter(Boolean).join('\n'),
    source: str(l.source), starred: !!l.starred, closedAddress: str(l.closedAddress), closedAmount: num(l.closedAmount) || '', closedAt: str(l.closedAt).slice(0, 10),
    createdAt: str(l.createdAt) || now, log: [],
  };
}
function oldEvent(e, now) {
  return {
    id: String(e.id), type: e.type === 'showing' ? 'showing' : 'task', scope: 'day', title: str(e.title), address: str(e.address), date: isDay(e.date) ? e.date : now.slice(0, 10),
    time: /^\d{2}:\d{2}/.test(e.time || '') ? e.time.slice(0, 5) : '', notes: str(e.notes), importance: importance(e.importance), done: !!e.done, order: Number(e.order) || 0, createdAt: str(e.createdAt) || now,
  };
}
const q = v => { const s = str(v); return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
export function toCsv(leads) {
  const cols = [['Name', l => l.name], ['Phone', l => l.phone], ['Email', l => l.email], ['Type', l => typeName(l.type)], ['Stage', l => stageName(l.stage)], ['Budget from', l => l.budgetMin], ['Budget to', l => l.budget], ['Beds', l => l.beds], ['Baths', l => l.baths], ['Area', l => l.area], ['Needs', l => l.needs], ['Move date', l => l.moveDate], ['Next step', l => l.nextStep], ['Next date', l => l.nextDate], ['Source', l => l.source], ['Closed address', l => l.closedAddress], ['Closed amount', l => l.closedAmount], ['Closed on', l => l.closedAt], ['Notes', l => l.notes], ['Homes picked', l => (l.homes || []).map(h => h.text).join('; ')], ['Agreed to emails', l => (l.emailOk ? str(l.emailOkAt).slice(0, 10) : '')], ['Added', l => str(l.createdAt).slice(0, 10)]];
  return '\ufeff' + [cols.map(c => q(c[0])), ...leads.map(l => cols.map(c => q(c[1](l))))].map(r => r.join(',')).join('\r\n');
}
