import React, { useState, useEffect } from 'react';
import { daysListed, listedDate } from '../utils/format.js';

const card = { borderTop:'1px solid var(--line)', padding:'28px 0' };
const sh   = { fontFamily:'var(--serif)', fontWeight:700, fontSize:22, lineHeight:1.2, color:'var(--ink)', marginBottom:16 };

// Facts only: no opinions about the seller, no guesses about negotiating room.
function buildFacts(listing, areaCount) {
  const facts = [];
  const isLease = listing.TransactionType === 'For Lease';
  const days = daysListed(listing);
  if (days != null) facts.push({
    icon: 'ti-calendar',
    label: days === 0 ? 'Listed today' : `Listed ${days} day${days === 1 ? '' : 's'} ago`,
    sub: `First listed ${listedDate(listing)}`,
  });
  if (listing.OriginalListPrice > 0 && listing.ListPrice > 0 && listing.OriginalListPrice !== listing.ListPrice) {
    const diff = listing.ListPrice - listing.OriginalListPrice;
    const pct = Math.abs(diff) / listing.OriginalListPrice * 100;
    facts.push({
      icon: 'ti-tag',
      label: `Asking price ${diff < 0 ? 'reduced' : 'increased'} ${pct < 0.1 ? 'slightly' : pct.toFixed(1) + '%'}`,
      sub: `From $${listing.OriginalListPrice.toLocaleString('en-CA')} to $${listing.ListPrice.toLocaleString('en-CA')}`,
    });
  }
  if (areaCount > 0) facts.push({
    icon: 'ti-map-pin',
    label: `${areaCount.toLocaleString('en-CA')} ${areaCount === 1 ? 'home' : 'homes'} for ${isLease ? 'lease' : 'sale'} nearby`,
    sub: `Same postal area (${listing.PostalCode.replace(/\s/g, '').slice(0, 3).toUpperCase()})`,
  });
  return facts;
}

export default function Signal({ listing }) {
  const [areaCount, setAreaCount] = useState(null);

  useEffect(() => {
    const postal = listing.PostalCode;
    if (!postal) return;
    const prefix = postal.replace(/\s/g,'').slice(0, 3);
    fetch(`/api/listings?page=1&limit=1&propertyType=Residential&transactionType=${encodeURIComponent(listing.TransactionType || 'For Sale')}&postalCode=${encodeURIComponent(prefix)}`)
      .then(r => r.json())
      .then(d => setAreaCount(typeof d.total === 'number' ? d.total : null))
      .catch(() => {});
  }, [listing.PostalCode, listing.TransactionType]);

  const signals = buildFacts(listing, areaCount);
  if (!signals.length) return null;

  return (
    <div style={card}>
      <h2 style={sh}>Market facts</h2>
      <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
        {signals.map((s, i) => (
          <div key={i} style={{ display:'flex', alignItems:'center', gap:12, padding:'6px 0' }}>
            <i className={`ti ${s.icon}`} style={{ fontSize:22, color:'#0F4C5C', margin:'0 4px' }} aria-hidden="true"/>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ fontSize:15, fontWeight:600, color:'var(--ink)', marginBottom:2 }}>{s.label}</div>
              <div style={{ fontSize:15, color:'var(--text-2)' }}>{s.sub}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
