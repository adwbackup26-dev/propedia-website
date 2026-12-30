// InstantFlow's link to the database. Every lead and calendar item is its own record, so saving one never touches another.
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, connectAuthEmulator, signInWithCredential } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, onSnapshot, setDoc, deleteDoc, getDocs, getDocFromServer, writeBatch, arrayUnion, deleteField, connectFirestoreEmulator } from 'firebase/firestore';
import { OWNER, RATES, addDays, iso } from './logic.js';

// These values only say which project to talk to. The database's own rules decide who gets in.
const app = initializeApp({
  apiKey: 'AIzaSyB0ijqPF4J0tvJGgaETPjko7JPsA14GoqQ', authDomain: 'instantflow-3f8fe.firebaseapp.com', projectId: 'instantflow-3f8fe',
  storageBucket: 'instantflow-3f8fe.firebasestorage.app', messagingSenderId: '702841101205', appId: '1:702841101205:web:f8d631acaf28cae8b8749c',
});
const auth = getAuth(app);
const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
const TEST = import.meta.env.VITE_FLOW_TEST === '1';
if (TEST) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}
const col = name => collection(db, 'crm', 'main', name);
const ref = (name, id) => doc(db, 'crm', 'main', name, id);
const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const now = () => new Date().toISOString();

export function useUser() {
  const [user, setUser] = useState(undefined);
  useEffect(() => onAuthStateChanged(auth, setUser), []);
  return user;
}
export async function signIn() {
  if (TEST) return signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: window.__who || OWNER, email: window.__who || OWNER, email_verified: true })));
  const p = new GoogleAuthProvider();
  p.setCustomParameters({ login_hint: OWNER });
  return signInWithPopup(auth, p);
}
export const leave = () => signOut(auth);
export const idToken = () => auth.currentUser.getIdToken(true);

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);
const NAMES = ['leads', 'events', 'marks', 'meta'];

export function StoreProvider({ children }) {
  const [data, setData] = useState({});
  const [error, setError] = useState('');
  const [unsaved, setUnsaved] = useState(0);
  const [toast, setToast] = useState(null);
  const timer = useRef();
  const [today, setToday] = useState(iso(new Date()));
  const [clock, setClock] = useState(new Date().toTimeString().slice(0, 5));

  useEffect(() => {
    const tick = () => { setToday(iso(new Date())); setClock(new Date().toTimeString().slice(0, 5)); };
    const t = setInterval(tick, 30000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', tick); };
  }, []);

  useEffect(() => {
    const stops = NAMES.map(name => onSnapshot(col(name), { includeMetadataChanges: true }, snap => {
      // An empty answer from the phone's own copy means "not loaded yet", never "you have no leads"
      if (snap.metadata.fromCache && snap.empty) return;
      setData(d => ({ ...d, [name]: { rows: snap.docs.map(x => ({ ...x.data(), id: x.id })), live: !snap.metadata.fromCache } }));
    }, e => { console.error(name, e.code); setError(e.code === 'permission-denied' ? 'The database refused to open. Please sign out and sign in again.' : 'Could not load your data. Check your internet and reload.'); }));
    return () => stops.forEach(s => s());
  }, []);

  function say(text, undo) { setToast({ text, undo }); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(null), undo ? 8000 : 4000); }
  // Shows at once on screen; "unsaved" counts down when the database confirms
  function track(p) {
    setUnsaved(n => n + 1);
    p.catch(e => { console.error('save', e.code); setError('Your last change was not saved. Please try again.'); }).finally(() => setUnsaved(n => n - 1));
    return p;
  }

  const ready = NAMES.every(n => data[n]);
  const live = NAMES.every(n => data[n]?.live);
  const value = useMemo(() => {
    const rows = n => data[n]?.rows || [];
    const meta = Object.fromEntries(rows('meta').map(m => [m.id, m]));
    const allLeads = rows('leads'), allEvents = rows('events');
    const st = meta.streak && Array.isArray(meta.streak.habits) ? meta.streak : null;
    const put = (name, id, patch) => track(setDoc(ref(name, id), patch, { merge: true }));
    return {
      ready, live,
      leads: allLeads.filter(l => !l.deletedAt), events: allEvents.filter(e => !e.deletedAt),
      deleted: [...allLeads.map(x => ({ ...x, kind: 'leads' })), ...allEvents.map(x => ({ ...x, kind: 'events' }))].filter(x => x.deletedAt).sort((a, b) => b.deletedAt.localeCompare(a.deletedAt)),
      streak: st, marks: Object.fromEntries(rows('marks').map(({ id, ...m }) => [id, m])), rates: { ...RATES, ...meta.settings?.rates }, mail: meta.emails || null,
      addLead(form) { const id = newId(); put('leads', id, { stage: 'new', log: [], ...form, createdAt: now(), updatedAt: now() }); return id; },
      saveLead: (id, patch, note) => put('leads', id, { ...patch, updatedAt: now(), ...(note ? { log: arrayUnion({ at: now(), text: note }) } : {}) }),
      addEvent(form) { const id = newId(); put('events', id, { type: 'task', scope: 'day', done: false, importance: 'normal', order: Date.now(), ...form, createdAt: now() }); return id; },
      saveEvent: (id, patch) => put('events', id, patch),
      remove(kind, item) {
        put(kind, item.id, { deletedAt: now() });
        say(`${item.name || item.title} deleted. You can restore it for 30 days.`, () => put(kind, item.id, { deletedAt: deleteField() }));
      },
      restore: (kind, id) => put(kind, id, { deletedAt: deleteField() }),
      mark: (day, habit, v) => put('marks', day, { [habit]: v || deleteField() }),
      saveStreak: patch => put('meta', 'streak', patch),
      saveMail: patch => put('meta', 'emails', patch),
      saveRates: rates => put('meta', 'settings', { rates }),
      snapshot: () => ({ app: 'instantflow-2', exportedAt: now(), leads: allLeads, events: allEvents, streak: st, marks: Object.fromEntries(rows('marks').map(({ id, ...m }) => [id, m])), settings: meta.settings || null, emails: meta.emails || null }),
      /** Adds what is missing. Never changes or removes a record that is already here. */
      async importBackup(b) {
        const add = [];
        const haveL = new Set(allLeads.map(l => l.id)), haveE = new Set(allEvents.map(e => e.id));
        const L = b.leads.filter(l => !haveL.has(l.id)), E = b.events.filter(e => !haveE.has(e.id));
        L.forEach(({ id, ...l }) => add.push(['leads', id, l])); E.forEach(({ id, ...e }) => add.push(['events', id, e]));
        const have = Object.fromEntries(rows('marks').map(({ id, ...m }) => [id, m]));
        let ticks = 0;
        for (const [day, m] of Object.entries(b.marks)) {
          const fresh = Object.fromEntries(Object.entries(m).filter(([h, v]) => !have[day]?.[h] && (v === 'done' || v === 'miss')));
          if (Object.keys(fresh).length) { add.push(['marks', day, fresh]); ticks += Object.keys(fresh).length; }
        }
        if (b.streak) {
          const mine = st?.habits || [], theirs = b.streak.habits;
          const merged = mine.map(h => { const o = theirs.find(x => x.id === h.id); return o?.createdOn && o.createdOn < h.createdOn ? { ...h, createdOn: o.createdOn } : h; });
          theirs.forEach(h => { if (!mine.some(x => x.id === h.id)) merged.push(h); });
          add.push(['meta', 'streak', { habits: merged, shootDay: st?.shootDay ?? b.streak.shootDay ?? 0, weekShoot: { ...b.streak.weekShoot, ...st?.weekShoot } }]);
        }
        if (b.settings?.rates && !meta.settings) add.push(['meta', 'settings', { rates: b.settings.rates }]);
        if (b.emails && !meta.emails) { const { id, ...e } = b.emails; add.push(['meta', 'emails', e]); }
        for (let i = 0; i < add.length; i += 400) {
          const batch = writeBatch(db);
          add.slice(i, i + 400).forEach(([n, id, d]) => batch.set(ref(n, id), JSON.parse(JSON.stringify(d)), { merge: true }));
          await track(batch.commit());
        }
        return { leads: L.length, events: E.length, ticks };
      },
    };
  }, [data, ready, live]);

  // Once a day: keep a full copy (30 days), and clear out things deleted more than 30 days ago
  const did = useRef('');
  useEffect(() => {
    if (!live || did.current === today) return;
    did.current = today;
    (async () => {
      const cut = addDays(today, -30);
      const first = ref('backups', `${today}_0`);
      const hasRows = value.leads.length || value.events.length;
      if (hasRows && !(await getDocFromServer(first)).exists()) {
        const text = JSON.stringify(value.snapshot()), size = 250000, parts = Math.ceil(text.length / size);
        for (let i = parts - 1; i >= 0; i--) await setDoc(ref('backups', `${today}_${i}`), { text: text.slice(i * size, (i + 1) * size), parts, leads: value.leads.length, events: value.events.length });
        for (const d of (await getDocs(col('backups'))).docs) if (d.id.slice(0, 10) < cut) await deleteDoc(d.ref);
      }
      for (const x of value.deleted) if (x.deletedAt.slice(0, 10) < cut) await deleteDoc(ref(x.kind, x.id));
    })().catch(e => { did.current = ''; console.error('daily copy', e.code || e.message); });
  }, [live, today]); // eslint-disable-line react-hooks/exhaustive-deps

  return <Ctx.Provider value={{ ...value, today, clock, error, clearError: () => setError(''), unsaved, toast, say, hideToast: () => setToast(null) }}>{children}</Ctx.Provider>;
}

/** Asks the server to send one email. Throws with a reason he can read. */
export async function sendEmail(what) {
  let r, d = {};
  try { r = await fetch('/instantflow/mail', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...what, idToken: await idToken() }) }); d = await r.json(); } catch { /* handled below */ }
  if (!r?.ok || !d.sent) throw new Error(d.error && r.status !== 404 ? (d.error === 'temporarily_unavailable' ? 'InstantFlow could not reach the database. Please try again.' : d.error) : 'Could not reach the server. Check your internet. If you are not sure it was sent, look at the history of the lead.');
}

/** Where Claude is connected. Removing one stops it at once. */
export const listConnections = async () => (await getDocs(col('connections'))).docs.map(d => ({ ...d.data(), id: d.id })).filter(c => c.turn > 0).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
export const disconnect = id => deleteDoc(ref('connections', id));

/** The daily copies kept in the database, newest first */
export async function listCopies() {
  const by = {};
  (await getDocs(col('backups'))).docs.forEach(d => { const [day, i] = d.id.split('_'); (by[day] ||= [])[i] = d.data(); });
  return Object.entries(by).filter(([, p]) => p[0] && p.filter(Boolean).length === p[0].parts).sort((a, b) => b[0].localeCompare(a[0])).map(([day, p]) => ({ day, leads: p[0].leads, events: p[0].events, text: p.map(x => x.text).join('') }));
}
