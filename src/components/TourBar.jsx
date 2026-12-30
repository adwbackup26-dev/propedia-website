// Homes the visitor has selected: book one tour for all of them, or compare them.
// The request goes to Anirudha as a WhatsApp message, which the visitor sees before sending.

import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Photo from './Photo.jsx';
import { formatPrice, formatAddress } from '../utils/format.js';
import '../styles/tour.css';

const DAYS  = ['Weekdays', 'Saturday', 'Sunday'];
const TIMES = ['Morning', 'Afternoon', 'Evening'];
const homesText = n => `${n} home${n === 1 ? '' : 's'}`;
const priceText = l => `${formatPrice(l.ListPrice)}${l.TransactionType === 'For Lease' ? '/month' : ''}`;

export function tourMessage(homes, { name, days, times, note }) {
  const when = [days.join(', '), times.join(', ')].filter(Boolean).join(' / ');
  return [
    `Hi Anirudha${name.trim() ? `, I'm ${name.trim()}` : ''}. I'd like to tour ${homes.length === 1 ? 'this home' : `these ${homes.length} homes`} from Propedia:`,
    homes.map((l, i) => `${i + 1}. ${formatAddress(l)}\n${priceText(l)}, MLS# ${l.ListingId || l.ListingKey}\nhttps://propedia.ca/listing/${l.ListingKey}`).join('\n\n'),
    [when && `Best times for me: ${when}`, note.trim() && `Note: ${note.trim()}`].filter(Boolean).join('\n'),
    homes.length === 1 ? 'Is it available, and can you arrange a tour?' : 'Are they available, and can you arrange one tour?',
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

export function TourSheet({ homes, onRemove, onClose }) {
  const box = useRef(null);
  const [name, setName]   = useState('');
  const [days, setDays]   = useState([]);
  const [times, setTimes] = useState([]);
  const [note, setNote]   = useState('');
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    const before = document.activeElement;
    box.current?.focus();
    const key = e => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', key);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = ''; before?.focus?.(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!homes.length) onClose(); }, [homes.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const link = `https://wa.me/16478035288?text=${encodeURIComponent(tourMessage(homes, { name, days, times, note }))}`;

  return (
    <div className="tour-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="tour-sheet" role="dialog" aria-modal="true" aria-labelledby="tour-title" tabIndex={-1} ref={box}>
        <header>
          <h2 id="tour-title">Book a tour of {homesText(homes.length)}</h2>
          <button onClick={onClose} aria-label="Close">×</button>
        </header>

        <div className="tour-body">
          <ol className="tour-homes">
            {homes.map(l => (
              <li key={l.ListingKey}>
                <Photo listingKey={l.ListingKey} style={{ width: 68, height: 50, borderRadius:10, flexShrink: 0 }}/>
                <span><strong>{priceText(l)}</strong>{formatAddress(l)}{l.ListOfficeName && <em>{l.ListOfficeName}</em>}</span>
                <button onClick={() => onRemove(l)} aria-label={`Remove ${formatAddress(l)}`}>×</button>
              </li>
            ))}
          </ol>
          <label className="tour-field">Your name<input type="text" autoComplete="given-name" value={name} onChange={e => setName(e.target.value)}/></label>
          <Picks label="Which days work for you?" options={DAYS} value={days} onChange={setDays}/>
          <Picks label="What time of day?" options={TIMES} value={times} onChange={setTimes}/>
          <label className="tour-field">Anything we should know? (optional)<input type="text" maxLength={300} value={note} onChange={e => setNote(e.target.value)} placeholder="Move-in date, pets, parking"/></label>
        </div>

        <footer>
          <a className="available-btn" href={link} target="_blank" rel="noopener noreferrer" onClick={() => setOpened(true)}>
            <i className="ti ti-brand-whatsapp" aria-hidden="true"/>Send tour request
          </a>
          <p role="status">{opened
            ? 'WhatsApp should now be open. Press send there to finish your request.'
            : 'Opens WhatsApp with your list ready to send. We confirm which homes are available and the time.'}</p>
        </footer>
      </div>
    </div>
  );
}

export default function TourBar({ saved, full, onRemove, onClear }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  if (!saved.length) return null;
  return (
    <>
      <div className="tour-spacer" aria-hidden="true"/>
      <div className="tour-bar" role="region" aria-label="Selected homes">
        <div className="tour-bar__thumbs" aria-hidden="true">
          {saved.slice(-5).map(l => <Photo key={l.ListingKey} listingKey={l.ListingKey} style={{ width: 46, height: 46, borderRadius:10 }}/>)}
        </div>
        <p aria-live="polite"><strong>{homesText(saved.length)} selected</strong><span className={full ? 'full' : undefined}>{full ? '10 is the most for one tour' : 'See them all in one tour'}</span></p>
        <button className="tour-bar__quiet" onClick={onClear}>Clear</button>
        {saved.length > 1 && <button className="tour-bar__quiet" onClick={() => navigate(`/compare?keys=${saved.map(l => l.ListingKey).join(',')}`)}>Compare</button>}
        <button className="available-btn" onClick={() => setOpen(true)}>Book a tour</button>
      </div>
      {open && <TourSheet homes={saved} onRemove={onRemove} onClose={() => setOpen(false)}/>}
    </>
  );
}
