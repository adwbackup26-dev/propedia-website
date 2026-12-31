// Homes the visitor has selected: book one tour for all of them, or compare them.
// A tour request is saved to the leads sheet first (api/tour.js), then WhatsApp or text opens with the message ready.

import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Photo from './Photo.jsx';
import Sheet from './Sheet.jsx';
import ShareSheet from './ShareSheet.jsx';
import { useShareLink } from '../hooks/useShareLink.js';
import { MAX_PICKS } from '../hooks/useListings.js';
import { MAX_COMPARE } from '../../lib/limits.js';
import { cleanPhone } from '../../lib/phone.js';
import { formatPrice, formatAddress } from '../utils/format.js';
import '../styles/tour.css';

const DAYS  = ['Weekdays', 'Saturday', 'Sunday'];
const TIMES = ['Morning', 'Afternoon', 'Evening'];
const homesText = n => `${n} home${n === 1 ? '' : 's'}`;
const priceText = l => l.StandardStatus === 'Closed' ? (l.TransactionType === 'For Lease' ? 'Leased' : 'Sold') : `${formatPrice(l.ListPrice)}${l.TransactionType === 'For Lease' ? '/month' : ''}`;

// One link instead of a long list. A single home links straight to its own page.
export function tourMessage(homes, link, { name, days, times, note }, ask) {
  const when = [days.join(', '), times.join(', ')].filter(Boolean).join(' / ');
  const one  = homes.length === 1;
  if (ask === 'similar') return [
    `Hi Anirudha${name.trim() ? `, I'm ${name.trim()}` : ''}. This home has been ${homes[0].TransactionType === 'For Lease' ? 'leased' : 'sold'}:\nhttps://propedia.ca/listing/${homes[0].ListingKey}`,
    note.trim() && `Note: ${note.trim()}`,
    'Can you help me find similar homes?',
  ].filter(Boolean).join('\n\n');
  return [
    `Hi Anirudha${name.trim() ? `, I'm ${name.trim()}` : ''}. ${ask ? "I'm interested in" : "I'd like to tour"} ${one ? 'this home' : `these ${homes.length} homes`}:\n${one ? `https://propedia.ca/listing/${homes[0].ListingKey}` : link}`,
    [when && `Best times for me: ${when}`, note.trim() && `Note: ${note.trim()}`].filter(Boolean).join('\n'),
    one ? 'Is it available?' : 'Are they available?',
  ].filter(Boolean).join('\n\n');
}

function Picks({ label, options, value, onChange }) {
  return (
    <fieldset className="tour-picks">
      <legend>{label}</legend>
      {options.map(o => (
        <label key={o} className={value.includes(o) ? 'on' : ''}>
          <input type="checkbox" checked={value.includes(o)} onChange={() => onChange(options.filter(x => (x === o) !== value.includes(x)))}/>{o}
        </label>
      ))}
    </fieldset>
  );
}

const WAYS = [['whatsapp', 'WhatsApp'], ['text', 'Text'], ['email', 'Email']];
const PHONE = '16478035288';

function Field({ id, label, error, ...input }) {
  return (
    <div className="tour-field">
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} {...input}/>
      {error && <p className="tour-error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}

// The same form, opened from different buttons. ask: which question it is, or empty for a tour request.
const ASK = {
  available: { title: 'Is it available?',      small: 'We check if it is available and offer you a time to see it.' },
  compare:   { title: 'Ask about these homes', small: 'We check which homes are available and answer your questions.' },
  similar:   { title: 'Find similar homes',    small: 'We look for homes like this one and send them to you.' },
};

export function TourSheet({ homes, onRemove, onClose, ask = '' }) {
  const [f, setF] = useState({ name: '', phone: '', email: '', contact: 'whatsapp', days: [], times: [], note: '', marketing: false, tour_check: '' });
  const [errors, setErrors] = useState({});
  const [allShown, setAllShown] = useState(homes.length <= 5);   // a long list would push the form off the screen
  const [state, setState]   = useState('form');   // form, saving, sent, failed
  const set = patch => { setF(p => ({ ...p, ...patch })); setErrors(e => Object.fromEntries(Object.entries(e).filter(([k]) => !(k in patch)))); };

  useEffect(() => { if (!homes.length) onClose(); }, [homes.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const { link } = useShareLink(homes);
  const message  = encodeURIComponent(tourMessage(homes, link, f, ask));
  const whatsapp = `https://wa.me/${PHONE}?text=${message}`;
  const sms      = `sms:+${PHONE}?&body=${message}`;
  const first    = f.name.trim().split(/\s+/)[0];

  const submit = async e => {
    e.preventDefault();
    if (state === 'saving') return;
    const wrong = {};
    if (!f.name.trim()) wrong.name = 'Please enter your name.';
    if (!cleanPhone(f.phone)) wrong.phone = 'Please enter a 10-digit phone number, or start with + for another country.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) wrong.email = 'Please enter a valid email address.';
    setErrors(wrong);
    if (Object.keys(wrong).length) { document.getElementById(`tour-${Object.keys(wrong)[0]}`)?.focus(); return; }
    setState('saving');
    const ok = await fetch('/api/tour', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...f, ask, keys: homes.map(l => l.ListingKey), homes: homes.map(l => `${formatAddress(l)} (${priceText(l)})`).join('; ') }),
    }).then(r => r.ok).catch(() => false);
    setState(ok ? 'sent' : 'failed');
    if (!ok || f.contact === 'email') return;
    // Phones go straight to the app. Computers get a new tab, and the button stays if the browser blocks it.
    if (f.contact === 'text' || window.matchMedia('(pointer: coarse)').matches) window.location.href = f.contact === 'text' ? sms : whatsapp;
    else window.open(whatsapp, '_blank', 'noopener');
  };

  if (state === 'sent' || state === 'failed') {
    const text = f.contact === 'text';
    return (
      <Sheet title={state === 'sent' ? 'We have your request' : 'Please send it another way'} onClose={onClose}>
        <div className="tour-body tour-done" role="status">
          {state === 'sent'
            ? <p>Thank you, {first}. Anirudha will {ask === 'similar' ? 'look for similar homes' : `check ${homes.length === 1 ? 'if the home is' : 'which homes are'} available`} and reply by {text ? 'text' : f.contact === 'email' ? 'email' : 'WhatsApp'}.</p>
            : <p>Sorry, we couldn't save your request, so Anirudha has not seen it yet. Please send it to him directly. Your message is ready.</p>}
          {(state === 'failed' || f.contact !== 'email') && <>
            {state === 'sent' && <p>{text ? 'Your text message' : 'WhatsApp'} should open now, with your message ready. Press send there to start the chat.</p>}
            <a className="available-btn" href={text ? sms : whatsapp} {...(text ? {} : { target: '_blank', rel: 'noopener noreferrer' })}>{!text && <i className="ti ti-brand-whatsapp" aria-hidden="true"/>}{text ? 'Open text message' : 'Open WhatsApp'}</a>
          </>}
          {state === 'failed' && <button className="available-btn available-btn--quiet" onClick={() => setState('form')}>Go back and try again</button>}
          {state === 'sent' && <button className="available-btn available-btn--quiet" onClick={onClose}>Keep browsing homes</button>}
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet title={ask ? ASK[ask].title : `Book a tour of ${homesText(homes.length)}`} onClose={onClose}>
      <form className="tour-form" onSubmit={submit} noValidate>
        <div className="tour-body">
          <ol className="tour-homes">
            {(allShown ? homes : homes.slice(0, 3)).map(l => (
              <li key={l.ListingKey}>
                <Photo listingKey={l.ListingKey} style={{ width: 68, height: 50, borderRadius:10, flexShrink: 0 }}/>
                <span><strong>{priceText(l)}</strong>{formatAddress(l)}{l.ListOfficeName && <em>{l.ListOfficeName}</em>}</span>
                {onRemove && <button type="button" onClick={() => onRemove(l)} aria-label={`Remove ${formatAddress(l)}`}>×</button>}
              </li>
            ))}
          </ol>
          {!allShown && <button type="button" className="tour-bar__quiet tour-more" onClick={() => setAllShown(true)}>Show all {homes.length} homes</button>}
          <Field id="tour-name" label="Your name" type="text" autoComplete="name" maxLength={100} required value={f.name} error={errors.name} onChange={e => set({ name: e.target.value })}/>
          <Field id="tour-phone" label="Phone number" type="tel" autoComplete="tel" maxLength={30} required value={f.phone} error={errors.phone} onChange={e => set({ phone: e.target.value })}/>
          <Field id="tour-email" label="Email address" type="email" autoComplete="email" maxLength={200} required value={f.email} error={errors.email} onChange={e => set({ email: e.target.value })}/>
          <fieldset className="tour-picks">
            <legend>How should we reply?</legend>
            {WAYS.map(([v, label]) => (
              <label key={v} className={f.contact === v ? 'on' : ''}><input type="radio" name="tour-contact" checked={f.contact === v} onChange={() => set({ contact: v })}/>{label}</label>
            ))}
          </fieldset>
          {ask !== 'similar' && <>
            <Picks label="Which days work for you? (optional)" options={DAYS} value={f.days} onChange={days => set({ days })}/>
            <Picks label="What time of day? (optional)" options={TIMES} value={f.times} onChange={times => set({ times })}/>
          </>}
          <Field id="tour-note" label="Anything we should know? (optional)" type="text" maxLength={300} value={f.note} onChange={e => set({ note: e.target.value })} placeholder={ask === 'similar' ? 'Area, budget, bedrooms' : 'Move-in date, pets, parking'}/>
          <label className="tour-agree">
            <input type="checkbox" checked={f.marketing} onChange={e => set({ marketing: e.target.checked })}/>
            <span>Email me new listings and market updates from Anirudha Warhadpande, Salesperson, HomeLife Miracle Realty Ltd., Brokerage. Optional. I can unsubscribe at any time.</span>
          </label>
          <input className="tour-check" type="text" name="tour_check" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.tour_check} onChange={e => set({ tour_check: e.target.value })}/>
          <p className="tour-small">We use your details to answer this request. 1339 Matheson Blvd E, Mississauga ON L4W 1R1 · 647-803-5288 · adwpande@gmail.com · <a href="/privacy" target="_blank" rel="noopener">Privacy policy</a></p>
        </div>
        <footer>
          <button type="submit" className="available-btn" disabled={state === 'saving'}>{state === 'saving' ? 'Sending…' : ask ? 'Ask Anirudha' : 'Send tour request'}</button>
          <p>{ask ? ASK[ask].small : 'We confirm which homes are available and the time.'}</p>
        </footer>
      </form>
    </Sheet>
  );
}

export default function TourBar({ saved, full, onRemove, onClear, last }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [sharing, setSharing] = useState(false);
  if (!saved.length) return last?.cleared.length ? (
    <div className="tour-bar tour-bar--note" role="status">
      <p><strong>New search, nothing selected</strong><span>Your last {homesText(last.cleared.length)} {last.cleared.length === 1 ? 'was' : 'were'} cleared.</span></p>
      <button className="tour-bar__quiet" onClick={last.undo}>Undo</button>
      <button className="tour-bar__quiet" onClick={last.hide}>OK</button>
    </div>
  ) : null;
  return (
    <>
      <div className="tour-spacer" aria-hidden="true"/>
      <div className="tour-bar" role="region" aria-label="Selected homes">
        <div className="tour-bar__thumbs" aria-hidden="true">
          {saved.slice(-5).map(l => <Photo key={l.ListingKey} listingKey={l.ListingKey} style={{ width: 46, height: 46, borderRadius:10 }}/>)}
        </div>
        <p aria-live="polite"><strong>{homesText(saved.length)} selected</strong><span className={full ? 'full' : undefined}>{full ? `${MAX_PICKS} is the most at one time` : 'Share them or see them in one tour'}</span></p>
        <button className="tour-bar__quiet" onClick={onClear}>Clear</button>
        {saved.length > 1 && saved.length <= MAX_COMPARE && <button className="tour-bar__quiet" onClick={() => navigate(`/compare?keys=${saved.map(l => l.ListingKey).join(',')}`)}>Compare</button>}
        <button className="available-btn available-btn--quiet" onClick={() => setSharing(true)}>Share</button>
        <button className="available-btn" onClick={() => setOpen(true)}>Book a tour</button>
      </div>
      {open && <TourSheet homes={saved} onRemove={onRemove} onClose={() => setOpen(false)}/>}
      {sharing && <ShareSheet homes={saved} onClose={() => setSharing(false)}/>}
    </>
  );
}
