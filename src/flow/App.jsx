import React, { useEffect, useState } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { OWNER } from './logic.js';
import { StoreProvider, leave, signIn, useStore, useUser } from './store.jsx';
import { VisitForm, VisitLinkForm } from './Visit.jsx';
import { Icon, SheetHost, useSheet } from './ui.jsx';
import { VoiceSheet } from './Voice.jsx';
import Today from './Today.jsx';
import { LeadPage, LeadsPage } from './Leads.jsx';
import { EmailsPage, PlanPage } from './Emails.jsx';
import CalendarPage from './Calendar.jsx';
import HabitsPage from './Habits.jsx';
import SettingsPage from './Settings.jsx';
import Connect from './Connect.jsx';

export default function App() {
  const user = useUser();
  if (user === undefined) return <p className="gate">Opening InstantFlow…</p>;
  if (!user) return <Gate />;
  if (user.email !== OWNER || !user.emailVerified) return <Gate wrong={user.email} />;
  if (window.location.pathname === '/instantflow/connect') return <Connect user={user} />;
  return <StoreProvider><SheetHost more={{ voice: VoiceSheet, visit: VisitForm, visitlink: VisitLinkForm }}><Shell /></SheetHost></StoreProvider>;
}

function Gate({ wrong }) {
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true); setMsg('');
    try { if (wrong) await leave(); await signIn(); } catch (e) {
      console.error('sign in', e.code);
      setMsg(e.code === 'auth/popup-blocked' ? 'Your browser blocked the Google window. Allow pop-ups for this site and try again.'
        : e.code === 'auth/unauthorized-domain' ? 'This web address is not on the Firebase allowed list yet.'
        : /popup-closed|cancelled/.test(e.code) ? '' : 'Google sign-in did not work. Check your internet and try again.');
    }
    setBusy(false);
  }
  return (
    <main className="gate">
      <h1>InstantFlow</h1>
      <p>{wrong ? `${wrong} cannot open this. It is private to Anirudha.` : 'Private to Anirudha. Sign in to continue.'}</p>
      <button className="btn gold" onClick={go} disabled={busy}>{busy ? 'Waiting for Google…' : wrong ? 'Use another account' : 'Sign in with Google'}</button>
      {msg && <p className="err" role="alert">{msg}</p>}
    </main>
  );
}

const TABS = [['/', 'Today', 'sun'], ['/leads', 'Leads', 'people'], ['/calendar', 'Calendar', 'cal'], ['/emails', 'Emails', 'mail'], ['/habits', 'Habits', 'habit']];
function Shell() {
  const s = useStore();
  const { pathname } = useLocation();
  const show = useSheet();
  const [slow, setSlow] = useState(false);
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => { const t = setTimeout(() => setSlow(true), 9000); return () => clearTimeout(t); }, []);
  const nav = <nav className="nav" aria-label="Main">
    <div className="nav__brand">InstantFlow</div>
    {TABS.map(([to, name, icon]) => <NavLink key={to} to={to} end={to === '/'}><i><Icon n={icon} size={22} /></i>{name}</NavLink>)}
    <NavLink to="/settings" className="nav__set"><i><Icon n="gear" size={22} /></i>Settings</NavLink>
  </nav>;
  return (
    <div className="shell">
      {nav}
      <div className="shell__main">
        {s.error && <div className="alert" role="alert"><span>{s.error}</span>{s.ready && <button onClick={s.clearError}>OK</button>}</div>}
        {!s.ready ? !s.error && <p className="loading">{slow ? 'Still loading. Check your internet. Your leads are safe.' : 'Loading your leads…'}</p> : (
          <Routes>
            <Route path="/" element={<Today />} />
            <Route path="/leads" element={<LeadsPage />} />
            <Route path="/leads/:id" element={<LeadPage />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/emails" element={<EmailsPage />} />
            <Route path="/emails/:key" element={<PlanPage />} />
            <Route path="/habits" element={<HabitsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
        <Offline />
      </div>
      {s.ready && <button className="mic" aria-label="Speak to add or update" title="Speak" onClick={() => show('voice', { about: pathname.match(/^\/leads\/([^/]+)/)?.[1] })}><Icon n="mic" size={26} /></button>}
      {s.toast && <div className="toast" role="status"><span>{s.toast.text}</span>{s.toast.undo && <button onClick={() => { s.toast.undo(); s.hideToast(); }}>Undo</button>}</div>}
    </div>
  );
}

function Offline() {
  const { unsaved } = useStore();
  const [show, setShow] = useState(false);
  useEffect(() => { if (!unsaved) return setShow(false); const t = setTimeout(() => setShow(true), 5000); return () => clearTimeout(t); }, [unsaved > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  return show ? <p className="offline" role="status">No internet. Your changes are kept on this device and will save when you are back online.</p> : null;
}
