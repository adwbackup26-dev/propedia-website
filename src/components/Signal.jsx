import React, { useState, useEffect } from 'react';
import { daysListed, listedDate } from '../utils/format.js';

const card = { background:'#161719', borderRadius:10, border:'1px solid rgba(255,255,255,.06)', padding:'15px 17px', marginBottom:11 };
const sh   = { fontSize:9, fontWeight:600, letterSpacing:'.12em', textTransform:'uppercase', color:'rgba(255,255,255,.28)', marginBottom:13, paddingBottom:9, borderBottom:'1px solid rgba(255,255,255,.05)', display:'flex', alignItems:'center', gap:7 };
const shI  = { fontSize:13, color:'#00B4A8' };

// Facts only: no opinions about the seller, no guesses about negotiating room.
function buildFacts(listing, areaCount) {
  const facts = [];
  const isLease = listing.TransactionType === 'For Lease';
  const days = daysListed(listing);
  if (days != null) facts.push({
    icon: '📅',
    label: days === 0 ? 'Listed today' : `Listed ${days} day${days === 1 ? '' : 's'} ago`,
    sub: `First listed ${listedDate(listing)}`,
  });
  if (listing.OriginalListPrice > 0 && listing.ListPrice > 0 && listing.OriginalListPrice !== listing.ListPrice) {
    const diff = listing.ListPrice - listing.OriginalListPrice;
    const pct = Math.abs(diff) / listing.OriginalListPrice * 100;
    facts.push({
      icon: '🏷️',
      label: `Asking price ${diff < 0 ? 'reduced' : 'increased'} ${pct < 0.1 ? 'slightly' : pct.toFixed(1) + '%'}`,
      sub: `From $${listing.OriginalListPrice.toLocaleString('en-CA')} to $${listing.ListPrice.toLocaleString('en-CA')}`,
    });
  }
  if (areaCount > 0) facts.push({
    icon: '📍',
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
      <div style={sh}><i className="ti ti-bolt" style={shI}/>Market facts</div>
      <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
        {signals.map((s, i) => (
          <div key={i} style={{ display:'flex', alignItems:'center', gap:12, padding:'10px 12px', background:'rgba(255,255,255,.03)', borderRadius:8, border:'1px solid rgba(255,255,255,.06)' }}>
            <div style={{ fontSize:22, flexShrink:0, width:32, textAlign:'center' }}>{s.icon}</div>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ fontSize:13, fontWeight:600, color:'rgba(255,255,255,.9)', marginBottom:2 }}>{s.label}</div>
              <div style={{ fontSize:11, color:'rgba(255,255,255,.4)' }}>{s.sub}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
