// "Claude wants to connect": the only place where a connection can be allowed
import React, { useState } from 'react';
import { idToken, leave } from './store.jsx';

export default function Connect({ user }) {
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(''), [no, setNo] = useState(false);
  const p = Object.fromEntries(new URLSearchParams(window.location.search));
  let back = '';
  try { back = new URL(p.redirect_uri).hostname; } catch { /* shown as broken below */ }
  const fine = p.client_id && p.code_challenge && (back === 'claude.ai' || back === 'claude.com');
  async function allow() {
    setBusy(true); setMsg('');
    try {
      const r = await fetch('/instantflow/oauth/approve', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...p, idToken: await idToken() }) });
      const d = await r.json();
      if (r.ok && d.to) { window.location.assign(d.to); return; }
      setMsg(d.error_description || 'InstantFlow could not connect right now. Please try again.');
    } catch { setMsg('Could not connect. Check your internet and try again.'); }
    setBusy(false);
  }
  if (!fine || no) return <main className="gate"><h1>InstantFlow</h1><p>{no ? 'Nothing was connected. You can close this page.' : 'Open this page from Claude: add InstantFlow as a connector there, then press Connect.'}</p></main>;
  return (
    <main className="gate">
      <h1>Connect Claude?</h1>
      <div className="consent">
        <p>Claude and Claude Duet will be able to:</p>
        <ul><li>See your leads, calendar, habits and earnings</li><li>Add and change leads, showings, to-dos and goals</li><li>Delete one at a time. You can restore it for 30 days</li></ul>
        <p>Claude cannot call, text or email anyone from InstantFlow.</p>
        <p><b>Only tap Allow if you just pressed Connect in your own Claude.</b> You will go back to {back}.</p>
        <p className="quiet">Signed in as {user.email}</p>
      </div>
      <button className="btn gold" onClick={allow} disabled={busy}>{busy ? 'Connecting…' : 'Allow'}</button>
      <button className="gate__no" onClick={() => setNo(true)} disabled={busy}>Do not allow</button>
      {msg && <p className="err" role="alert">{msg}</p>}
    </main>
  );
}
