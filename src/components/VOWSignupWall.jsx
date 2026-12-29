// src/components/VOWSignupWall.jsx
// Early-access sign-up for the future "Sold prices and analysis" feature.
// It does not unlock any data today, and must not say that it does.

import React, { useState } from 'react';
import { setVOWSession } from '../hooks/useListings.js';

const inp = {
  width: '100%', height: 46, background: 'rgba(255,255,255,.06)',
  border: '1px solid rgba(255,255,255,.2)', borderRadius: 7,
  padding: '0 13px', fontSize: 16, color: '#fff',
  fontFamily: 'inherit', boxSizing: 'border-box',
};
const lbl = { display: 'block', fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,.75)', marginBottom: 6 };
const btn = {
  width: '100%', minHeight: 46, background: '#00B4A8', color: '#06201E',
  border: 'none', borderRadius: 7, fontSize: 15, fontWeight: 700,
  cursor: 'pointer', fontFamily: 'inherit',
};

export default function VOWSignupWall({ onSuccess, onDismiss, listingKey = '', listingAddress = '' }) {
  const [name,    setName]    = useState('');
  const [email,   setEmail]   = useState('');
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done,    setDone]    = useState(false);
  const [error,   setError]   = useState('');

  const submit = async e => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError('Please enter a valid email address.'); return; }
    if (!consent) { setError('Please tick the box so we can email you.'); return; }
    setLoading(true); setError('');
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, consent, listingKey, listingAddress }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
      setVOWSession();
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const close = () => (done ? onSuccess?.() : onDismiss?.());

  return (
    <div className="vow-overlay" onClick={e => { if (e.target === e.currentTarget) close(); }}>
      <div className="vow-modal" role="dialog" aria-modal="true" aria-labelledby="signup-title">
        <button onClick={close} aria-label="Close" style={{
          position: 'absolute', top: 10, right: 10, width: 44, height: 44, borderRadius: '50%',
          border: 'none', background: 'transparent', color: 'rgba(255,255,255,.7)',
          fontSize: 24, cursor: 'pointer', lineHeight: 1,
        }}>×</button>

        {done ? (
          <div style={{ textAlign: 'center', padding: '20px 0 4px' }}>
            <h2 id="signup-title" style={{ fontSize: 24, fontWeight: 700, color: '#fff', margin: '0 0 10px' }}>You're on the list</h2>
            <p style={{ fontSize: 15, color: 'rgba(255,255,255,.7)', lineHeight: 1.6, margin: '0 0 22px' }}>
              We'll email you when sold prices and analysis are ready on Propedia.
            </p>
            <button style={btn} onClick={close}>Keep browsing homes</button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <p style={{ fontSize: 13, fontWeight: 700, color: '#00B4A8', margin: '0 0 8px' }}>Coming soon</p>
            <h2 id="signup-title" style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-.02em', color: '#fff', margin: '0 32px 10px 0', lineHeight: 1.2 }}>
              Sold prices and analysis
            </h2>
            <p style={{ fontSize: 15, color: 'rgba(255,255,255,.7)', lineHeight: 1.6, margin: '0 0 20px' }}>
              We're building a secure member area with sold prices and market analysis. Leave your email and we'll tell you when it opens.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={lbl} htmlFor="signup-name">First name</label>
                <input id="signup-name" style={inp} type="text" autoComplete="given-name" value={name} onChange={e => setName(e.target.value)} autoFocus/>
              </div>
              <div>
                <label style={lbl} htmlFor="signup-email">Email address</label>
                <input id="signup-email" style={inp} type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required/>
              </div>
              <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 13, color: 'rgba(255,255,255,.75)', lineHeight: 1.5, cursor: 'pointer' }}>
                <input id="signup-consent" type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)}
                  style={{ width: 20, height: 20, marginTop: 1, accentColor: '#00B4A8', flexShrink: 0 }}/>
                <span>Yes, email me about this feature and property updates from Anirudha Warhadpande, Salesperson, HomeLife Miracle Realty Ltd., Brokerage. I can unsubscribe at any time.</span>
              </label>
              {error && <p role="alert" style={{ fontSize: 14, color: '#F87171', margin: 0 }}>{error}</p>}
              <button type="submit" style={{ ...btn, opacity: loading ? .6 : 1 }} disabled={loading}>{loading ? 'Saving…' : 'Join the early-access list'}</button>
              <p style={{ fontSize: 12, color: 'rgba(255,255,255,.55)', lineHeight: 1.6, margin: 0 }}>
                1339 Matheson Blvd E, Mississauga ON L4W 1R1 · 647-803-5288 · adwpande@gmail.com ·{' '}
                <a href="/privacy" target="_blank" rel="noopener" style={{ color: '#00B4A8' }}>Privacy policy</a>
              </p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
