// "Email me new homes" on a curated list. We send one email first, and the alerts start only after they tap Yes in it.
import React, { useState } from 'react';
import Sheet from './Sheet.jsx';
import '../styles/tour.css';

export default function AlertSheet({ find, lease, onClose }) {
  const [f, setF] = useState({ name: '', email: '', check: '' });
  const [state, setState] = useState('form'), [error, setError] = useState('');
  const set = patch => { setF(p => ({ ...p, ...patch })); setError(''); };
  const submit = async e => {
    e.preventDefault();
    if (state === 'busy') return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) { setError('Please enter a valid email address.'); document.getElementById('alert-email')?.focus(); return; }
    setState('busy');
    const r = await fetch('/api/alert', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, list: `${find.slug}.${lease ? 'lease' : 'sale'}` }) }).catch(() => null);
    const d = await r?.json().catch(() => ({}));
    if (r?.ok) setState('sent'); else { setState('form'); setError(d?.error && r.status !== 503 ? d.error : 'Alerts are not available right now. Please try again later.'); }
  };
  if (state === 'sent') return (
    <Sheet title="Check your email" onClose={onClose}>
      <div className="tour-body tour-done" role="status">
        <p>We sent an email to <strong>{f.email.trim()}</strong>. Tap the gold button in it to start your alerts.</p>
        <p>If you don't see it in a few minutes, look in your spam folder.</p>
        <button className="available-btn available-btn--quiet" onClick={onClose}>Keep looking at homes</button>
      </div>
    </Sheet>
  );
  return (
    <Sheet title="Email me new homes" onClose={onClose}>
      <form className="tour-form" onSubmit={submit} noValidate>
        <div className="tour-body">
          <p><strong>{find.title}{find.school ? (lease ? ', for lease' : ', for sale') : ''}</strong></p>
          <p>One email in the morning, only on days when new homes join this list.</p>
          <div className="tour-field"><label htmlFor="alert-email">Email address</label>
            <input id="alert-email" type="email" autoComplete="email" maxLength={200} required value={f.email} aria-invalid={!!error} aria-describedby={error ? 'alert-error' : undefined} onChange={e => set({ email: e.target.value })}/>
            {error && <p className="tour-error" id="alert-error" role="alert">{error}</p>}</div>
          <div className="tour-field"><label htmlFor="alert-name">First name (optional)</label><input id="alert-name" type="text" autoComplete="given-name" maxLength={60} value={f.name} onChange={e => set({ name: e.target.value })}/></div>
          <input className="tour-check" type="text" name="check" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.check} onChange={e => set({ check: e.target.value })}/>
          <p className="tour-small">The emails come from Anirudha Warhadpande, Salesperson, HomeLife Miracle Realty Ltd., Brokerage, 1339 Matheson Blvd E, Mississauga ON L4W 1R1, 647-803-5288. You can stop them at any time with the link in each email. <a href="/privacy" target="_blank" rel="noopener">Privacy policy</a></p>
        </div>
        <footer><button type="submit" className="available-btn" disabled={state === 'busy'}>{state === 'busy' ? 'Sending…' : 'Start my alerts'}</button><p>We send you one email first, to check the address is yours.</p></footer>
      </form>
    </Sheet>
  );
}
