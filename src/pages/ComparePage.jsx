// Compare up to 20 homes side by side. The homes are in the web address, so the page can be shared.

import ListingNotice from '../components/ListingNotice.jsx';
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Photo from '../components/Photo.jsx';
import { TourSheet } from '../components/TourBar.jsx';
import { useCompare } from '../hooks/useListings.js';
import { bedsText, formatAddress, propertyTypeLabel, daysListed } from '../utils/format.js';
import { MAX_COMPARE } from '../../lib/limits.js';
import '../styles/compare.css';
import Wordmark from '../components/Wordmark.jsx';

const money = n => `$${Math.round(n).toLocaleString('en-CA')}`;

// [label, value]. A null value shows as "Not given", never as a guess.
const ROWS = [
  ['Type',           l => (l.PropertySubType ? propertyTypeLabel(l.PropertySubType) : null)],
  ['Bedrooms',       l => (l.BedroomsTotal == null ? null : bedsText(l))],
  ['Bathrooms',      l => l.BathroomsTotalInteger],
  ['Size',           l => (l.LivingAreaRange ? `${l.LivingAreaRange} sq ft` : null)],
  ['Parking',        l => (l.ParkingTotal == null ? null : l.ParkingTotal === 0 ? 'None' : `${l.ParkingTotal} space${l.ParkingTotal === 1 ? '' : 's'}`)],
  ['Time on market', l => {
    const d = l.StandardStatus === 'Closed' ? null : daysListed(l);
    return d == null ? null : d === 0 ? 'New' : `${d} day${d === 1 ? '' : 's'}`;
  }],
  ['Listed by',      l => l.ListOfficeName],
  ['MLS® number',    l => l.ListingId || l.ListingKey],
];

function price(l) {
  const lease = l.TransactionType === 'For Lease';
  if (l.StandardStatus === 'Closed') return lease ? 'Leased' : 'Sold';
  return l.ListPrice > 0 ? `${money(l.ListPrice)}${lease ? '/mo' : ''}` : 'Price not given';
}

export default function ComparePage() {
  const navigate = useNavigate();
  const [sp, setSp] = useSearchParams();
  const raw  = sp.get('keys') || '';
  const keys = [...new Set(raw.split(',').map(k => k.trim()).filter(k => /^[A-Za-z0-9-]{3,40}$/.test(k)))].slice(0, MAX_COMPARE);
  const { saved, toggleSave } = useCompare();
  const [homes, setHomes] = useState({});   // key → listing, or null if it could not be loaded
  const [copied, setCopied] = useState(false);
  const [asking, setAsking] = useState(false);
  const loaded = keys.map(k => homes[k]).filter(Boolean);

  useEffect(() => {
    let live = true;
    keys.filter(k => homes[k] === undefined).forEach(k => {
      fetch(`/api/listing?listingKey=${encodeURIComponent(k)}`)
        .then(r => (r.ok ? r.json() : null))
        .then(d => live && setHomes(h => ({ ...h, [k]: d?.listing || null })))
        .catch(() => live && setHomes(h => ({ ...h, [k]: null })));
    });
    return () => { live = false; };
  }, [raw]); // eslint-disable-line react-hooks/exhaustive-deps

  const remove = k => {
    const s = saved.find(l => l.ListingKey === k);
    if (s) toggleSave(s);
    const left = keys.filter(x => x !== k);
    setSp(left.length ? { keys: left.join(',') } : {}, { replace: true });
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(window.location.href); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { /* the address bar still has the link */ }
  };

  const cell = (k, get) => {
    if (homes[k] === undefined) return <span className="cmp-dim">Loading…</span>;
    if (homes[k] === null) return <span className="cmp-dim">–</span>;
    const v = get(homes[k]);
    return v == null || v === '' ? <span className="cmp-dim">Not given</span> : v;
  };

  return (
    <div className="cmp-page">
      <header className="cmp-head">
        <Wordmark/>
        {/* Go back to the same search if they came from one */}
        <button className="cmp-back" onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/'))}>← Back to homes</button>
        {keys.length > 1 && <button className="cmp-copy" onClick={copy} aria-live="polite">{copied ? 'Link copied' : 'Copy link to share'}</button>}
      </header>

      <main className="cmp-main">
        <h1>Compare homes</h1>
        {keys.length === 0 ? (
          <div className="cmp-empty">
            <p>No homes to compare yet. On any home, press Select. Choose two or more, then press Compare.</p>
            <Link to="/" className="cmp-btn">Browse homes</Link>
          </div>
        ) : (
          <>
            {keys.length === 1 && <p className="cmp-note">Add at least one more home to compare. <Link to="/">Browse homes</Link></p>}
            <div className="cmp-scroll" tabIndex={0} role="region" aria-label="Home comparison table">
              <table className="cmp-table">
                <thead>
                  <tr>
                    <th scope="col"><span className="cmp-sr">Detail</span></th>
                    {keys.map(k => {
                      const l = homes[k];
                      return (
                        <th scope="col" key={k}>
                          <div className="cmp-home">
                            <button className="cmp-x" onClick={() => remove(k)} aria-label={`Remove ${l ? formatAddress(l) : k}`}>×</button>
                            <Photo listingKey={k} alt="" style={{ width: '100%', height: 130, borderRadius:10 }}/>
                            {l === undefined ? <p className="cmp-dim">Loading…</p> : l === null ? <p className="cmp-dim">This home ({k}) is no longer available.</p> : (
                              <>
                                <p className="cmp-price">{price(l)}</p>
                                <p className="cmp-addr">{formatAddress(l)}</p>
                                <Link to={`/listing/${k}`} className="cmp-link">View home</Link>
                              </>
                            )}
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map(([label, get]) => (
                    <tr key={label}><th scope="row">{label}</th>{keys.map(k => <td key={k}>{cell(k, get)}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
            {loaded.length > 0 && <button className="cmp-btn" onClick={() => setAsking(true)} aria-haspopup="dialog">Ask about {loaded.length === 1 ? 'this home' : 'these homes'}</button>}
            {asking && <TourSheet ask="compare" homes={loaded} onClose={() => setAsking(false)}/>}
          </>
        )}
        <p className="cmp-legal">
          Listing data provided by TRREB through PropTx. <ListingNotice/> Confirm details before you decide.
          Propedia is operated by Anirudha Warhadpande, Salesperson, HomeLife Miracle Realty Ltd., Brokerage. <a href="/anirudha">About Anirudha</a> · <a href="/terms">Terms</a> · <a href="/privacy">Privacy</a>
        </p>
      </main>
    </div>
  );
}
