// The demo's stand-in for src/flow/store.jsx: made-up people, kept only in this browser tab.
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { OWNER, RATES, addDays, addMonths, iso, monthStart, usualHabits, weekStart } from '../src/flow/logic.js';
import { nextStep } from '../src/flow/emails.js';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);
const ME = { email: OWNER, emailVerified: true };
export const useUser = () => ME;
export const signIn = async () => {}, leave = async () => {}, idToken = async () => '';
export const listConnections = async () => [], disconnect = async () => {}, listCopies = async () => [];
let sent = () => {};
export async function sendEmail(what) {
  if (what.test) throw new Error('This is a demo, so no test email goes out.');
  sent(what);
}

const KEY = 'instantflow-demo-1', CLOCK = '09:40';   // always mid-morning, so the day looks the same whenever it is opened
const stamp = min => new Date(Date.now() - min * 6e4).toISOString();
function sample() {
  const T = iso(new Date()), d = n => addDays(T, n), soon = n => (d(-n) < monthStart(T) ? monthStart(T) : d(-n));
  const L = (n, name, type, stage, o = {}) => ({ id: `l${n}`, name, type, stage, phone: `416-555-01${10 + n}`, email: `${name.split(' ')[0].toLowerCase()}@example.com`, source: 'Referral', createdAt: stamp(1440 * (n + 2)), log: [], ...o });
  const E = (n, title, o) => ({ id: `e${n}`, title, type: 'task', scope: 'day', date: T, time: '', done: false, importance: 'normal', order: n, createdAt: stamp(3000), ...o });
  const web = 'Your website';
  const leads = [
    L(1, 'Priya Nair', 'lease', 'new', { createdAt: stamp(12), source: web, budget: 3200, beds: '3', baths: '2', area: 'Churchill Meadows', homesLink: 'https://yourwebsite.ca', homes: [{ key: 'A1', text: '14 Sample Crescent, Mississauga' }, { key: 'B2', text: '220 Example Road, Unit 8, Mississauga' }], log: [{ at: stamp(12), text: 'Visit request on your website' }], asked: stamp(12), askedText: 'Visit request. 14 Sample Crescent, Mississauga', visits: [{ id: 'v1', at: stamp(12), key: '', home: '14 Sample Crescent, Mississauga', rent: 2890, days: [d(1), d(2)], times: ['11 am to 1 pm', '3 to 5 pm'], people: '4', move: addMonths(T, 1), signers: [{ source: 'Job (salary or hourly)', income: 5200, work: 5200, other: 0, kinds: [], proof: ['Pay stubs', 'Job letter'], credit: '660 or more' }, { source: 'Self-employed', income: 2300, work: 1400, other: 900, kinds: ['Child benefit'], proof: ['Bank statements', 'Benefit or pension letter'], credit: 'Below 600' }], paid: 'Bank or cheque', rented: 'Yes, I rent now', note: 'We have a small dog.' }] }),
    L(2, 'Daniel Osei', 'buy', 'showing', { starred: true, source: web, budgetMin: 850000, budget: 950000, beds: '3+', baths: '3', area: 'Milton, Oakville', moveDate: addMonths(T, 3), nextStep: 'Send the comparable sales', nextDate: T, emailOk: true, emailOkAt: stamp(9000), emailOkHow: 'On a call', needs: 'Wants a finished basement and a school within walking distance.', log: [{ at: stamp(20000), text: 'Called, no answer' }, { at: stamp(12000), text: 'Talked on the phone: pre-approved, wants to see semis' }, { at: stamp(4300), text: 'Moved to Showing' }] }),
    L(3, 'Marcus Bell', 'lease', 'showing', { source: 'Facebook Marketplace', budget: 2700, beds: '2', area: 'Square One', nextStep: 'Confirm the 11 am showing', nextDate: T, emailOk: true, emailOkAt: stamp(9000), emailOkHow: 'On your website', plan: { key: 'renters', run: 'a', started: d(-3), step: 1, next: T, ended: '' } }),
    L(4, 'Sofia Almeida', 'lease', 'offer', { source: 'Instagram', budget: 3450, beds: '3', baths: '2.5', area: 'Meadowvale', nextStep: 'Ask the landlord for an answer', nextDate: d(-1) }),
    L(5, 'Imran Qureshi', 'buy', 'contacted', { source: 'Open house', budget: 720000, beds: '2', area: 'Brampton', nextStep: 'Ask about pre-approval', nextDate: d(2) }),
    L(6, 'Grace Liu', 'landlord', 'contacted', { source: 'Past client', budget: 3100, beds: '3', area: '88 Example Drive, Mississauga', nextStep: 'Send the listing papers', nextDate: d(1) }),
    L(7, 'Tom Becker', 'lease', 'contacted', { budget: 2400, beds: '1', area: 'Port Credit', nextStep: 'Call back', nextDate: d(4) }),
    L(8, 'Elena Petrova', 'sell', 'contacted', { budget: 1099000, beds: '4', area: '9 Sample Court, Oakville', nextStep: 'Home value visit', nextDate: d(5) }),
    L(9, 'Aisha Rahman', 'lease', 'contacted', { source: 'TikTok', budget: 3300, beds: '4', area: 'Milton' }),
    L(10, 'Noah Clarke', 'lease', 'closed', { closedAmount: 3400, closedAddress: '31 Example Way, Mississauga', closedAt: soon(3), budget: 3400 }),
    L(11, 'Omar Haddad', 'buy', 'closed', { closedAmount: 815000, closedAddress: '7 Example Lane, Brampton', closedAt: soon(9), budget: 830000 }),
    L(12, 'Hana Suzuki', 'lease', 'closed', { closedAmount: 2850, closedAddress: '402 Sample Avenue, Milton', closedAt: d(-40), budget: 2850 }),
  ];
  const events = [
    E(1, 'Record a home tour', { time: '08:30', done: true }),
    E(2, 'Marcus Bell', { type: 'showing', leadId: 'l3', time: '11:00', address: '120 Sample Boulevard, Unit 1204, Mississauga' }),
    E(3, 'Daniel Osei', { type: 'showing', leadId: 'l2', time: '15:00', address: '55 Sample Street, Milton' }),
    E(4, 'Call the photographer', { time: '13:00' }),
    E(5, 'Send offer papers to Sofia', { importance: 'high' }), E(6, 'Book photos for Grace’s home', {}), E(7, 'Pay board dues', { done: true }),
    E(8, 'Tom Becker', { type: 'showing', leadId: 'l7', time: '14:00', date: d(1), address: '5 Example Lakeshore Road, Mississauga' }), E(9, 'Call the stager', { date: d(1) }),
    E(10, 'Imran Qureshi', { type: 'showing', leadId: 'l5', time: '17:00', date: d(-1), address: '9 Sample Trail, Brampton' }), E(11, 'Open house', { date: d(3), time: '12:00', address: '9 Sample Court, Oakville' }),
    E(12, 'Contact 20 new leads', { scope: 'week', date: weekStart(T) }), E(13, 'Post 5 home tours', { scope: 'week', date: weekStart(T), done: true }), E(14, 'Close 3 deals', { scope: 'month', date: monthStart(T) }),
  ];
  const habits = usualHabits(d(-60)), marks = {};
  for (let i = 0; i <= 60; i++) { const m = {}; habits.forEach((h, k) => { if (i === 0 ? k < 3 : (i * 7 + k * 5) % 11 > 2) m[h.id] = 'done'; }); marks[d(-i)] = m; }
  return { day: T, leads, events, marks, streak: { habits, shootDay: 6, weekShoot: {} }, mail: { renters: { approvedAt: stamp(9000) } }, rates: RATES };
}
function open() {
  try { const x = JSON.parse(sessionStorage.getItem(KEY)); if (x?.day === iso(new Date())) return x; } catch { /* start fresh */ }
  return sample();
}
const VISITORS = [
  ['Leila Haddad', 'lease', { budget: 2950, beds: '2', baths: '2', area: 'Port Credit' }, ['18 Example Harbour, Unit 905, Mississauga', '6 Sample Pier Road, Mississauga']],
  ['Ben Fraser', 'buy', { budget: 890000, beds: '3', area: 'Brampton' }, ['41 Sample Meadow Drive, Brampton']],
  ['Nadia Rossi', 'lease', { budget: 3600, beds: '4', area: 'Oakville' }, ['73 Example Oak Avenue, Oakville', '12 Sample Ridge, Oakville', '5 Example Glen, Oakville']],
];

function Film({ close }) {
  const d = useRef();
  useEffect(() => { d.current.showModal(); }, []);
  return <dialog ref={d} className="demo__film" aria-label="Video tour" onClose={close} onClick={e => e.target === d.current && d.current.close()}>
    <div><h2>Video tour, 3 minutes</h2><button onClick={() => d.current.close()}>Close</button></div>
    <video src="/instantflow-video/tour.mp4" poster="/instantflow-video/poster.jpg" controls autoPlay playsInline><track kind="captions" src="/instantflow-video/tour.vtt" srcLang="en" label="English" /></video>
  </dialog>;
}
export function StoreProvider({ children }) {
  const [db, setDb] = useState(open), [toast, setToast] = useState(null), [help, setHelp] = useState(() => { try { return !sessionStorage.getItem(`${KEY}-seen`); } catch { return true; } });
  const [film, setFilm] = useState(false);
  const timer = useRef(), n = useRef(0), now = () => new Date().toISOString();
  useEffect(() => { try { sessionStorage.setItem(KEY, JSON.stringify(db)); } catch { /* the demo still works, it just forgets on reload */ } }, [db]);
  const say = (text, undo) => { setToast({ text, undo }); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(null), undo ? 8000 : 4000); };
  useEffect(() => { const f = e => say(e.detail); window.addEventListener('demo-say', f); return () => window.removeEventListener('demo-say', f); }, []);
  const put = (k, id, patch, note) => setDb(o => ({ ...o, [k]: o[k].map(x => (x.id === id ? { ...x, ...patch, ...(note ? { log: [...(x.log || []), { at: now(), text: note }] } : {}) } : x)) }));
  const add = (k, x) => { const id = `n${Date.now()}-${n.current++}`; setDb(o => ({ ...o, [k]: [...o[k], { id, createdAt: now(), ...x }] })); return id; };
  const hide = () => { setHelp(false); try { sessionStorage.setItem(`${KEY}-seen`, '1'); } catch { /* fine */ } };
  sent = ({ leadId, step }) => { const l = db.leads.find(x => x.id === leadId); put('leads', leadId, { plan: nextStep(l.plan, db.day) }, `Email ${step + 1} sent`); };
  function visitor() {
    const left = VISITORS.find(([name]) => !db.leads.some(l => l.name === name));
    if (!left) return say('All the sample visitors have come in. Tap Start over to see them again.');
    const [name, type, more, homes] = left, i = VISITORS.indexOf(left);
    add('leads', { name, type, ...more, stage: 'new', phone: `416-555-01${30 + i}`, email: `${name.split(' ')[0].toLowerCase()}@example.com`, source: 'Your website', homesLink: 'https://yourwebsite.ca', homes: homes.map((text, k) => ({ key: `V${i}${k}`, text })), log: [{ at: now(), text: `Asked for a tour of ${homes.length} ${homes.length === 1 ? 'home' : 'homes'} on your website` }] });
    hide(); window.scrollTo(0, 0);
    say(`${name} just asked for a tour on your website. It is on the Today page.`);
  }
  const both = [...db.leads.map(x => ({ ...x, kind: 'leads' })), ...db.events.map(x => ({ ...x, kind: 'events' }))];
  const v = {
    ready: true, live: true, error: '', clearError() {}, unsaved: 0, today: db.day, clock: CLOCK, toast, say, hideToast: () => setToast(null),
    leads: db.leads.filter(x => !x.deletedAt), events: db.events.filter(x => !x.deletedAt), deleted: both.filter(x => x.deletedAt).sort((a, b) => b.deletedAt.localeCompare(a.deletedAt)),
    streak: db.streak, marks: db.marks, rates: db.rates, mail: db.mail,
    addLead: f => add('leads', { stage: 'new', log: [], ...f }), saveLead: (id, p, note) => put('leads', id, p, note),
    addEvent: f => add('events', { type: 'task', scope: 'day', done: false, importance: 'normal', order: Date.now(), ...f }), saveEvent: (id, p) => put('events', id, p),
    remove(k, x) { put(k, x.id, { deletedAt: now() }); say(`${x.name || x.title} deleted. You can restore it for 30 days.`, () => put(k, x.id, { deletedAt: '' })); }, restore: (k, id) => put(k, id, { deletedAt: '' }),
    mark: (day, h, val) => setDb(o => { const m = { ...o.marks[day] }; if (val) m[h] = val; else delete m[h]; return { ...o, marks: { ...o.marks, [day]: m } }; }),
    saveStreak: p => setDb(o => ({ ...o, streak: { ...o.streak, ...p, weekShoot: { ...o.streak.weekShoot, ...p.weekShoot } } })),
    saveMail: p => setDb(o => { const m = { ...o.mail }; for (const k in p) m[k] = { ...m[k], ...p[k], edits: { ...m[k]?.edits, ...p[k].edits } }; return { ...o, mail: m }; }),
    saveRates: rates => setDb(o => ({ ...o, rates })), snapshot: () => ({}), importBackup: async () => ({ leads: 0, events: 0, ticks: 0 }),
    startOver() { setDb(sample()); say('The sample clients are back the way they were.'); window.scrollTo(0, 0); },
  };
  return <Ctx.Provider value={v}>
    <aside className="demo" aria-label="About this demo">
      <div className="demo__bar"><p><b>Demo.</b> Made-up clients. Nothing is sent.</p><button onClick={() => setFilm(true)}>Watch the video</button><button onClick={visitor}>Get a website lead</button><button aria-expanded={help} onClick={() => (help ? hide() : setHelp(true))}>{help ? 'Hide tips' : 'What to try'}</button><button onClick={v.startOver}>Start over</button></div>
      {help && <div className="demo__try"><h2>Try these five things</h2><ol><li>Tap <b>Get a website lead</b> above and watch the new client appear.</li><li>Open Daniel Osei and add a note.</li><li>Tap the microphone button and say “Add a new lead, Ravi, renting, budget 2,800, in Milton”.</li><li>Answer <b>Did this happen?</b> for yesterday’s showing.</li><li>On Leads, choose Show, then Closed, to see what you earned.</li></ol><button className="btn gold" onClick={hide}>Start</button></div>}
    </aside>
    {film && <Film close={() => setFilm(false)} />}
    {children}
  </Ctx.Provider>;
}
