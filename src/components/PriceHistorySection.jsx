// src/components/PriceHistorySection.jsx
// Listing timeline: only facts from the listing record. TRREB gives the original and
// current asking price but not the date of a change, so no change date is shown.

import React from 'react';
import { listedDate, daysListed } from '../utils/format.js';

const fmt = n => '$' + Math.round(n).toLocaleString('en-CA');
const row = { display:'flex', justifyContent:'space-between', gap:16, padding:'11px 0', borderBottom:'1px solid rgba(255,255,255,.06)', fontSize:13 };
const key = { color:'rgba(255,255,255,.55)' };
const val = { color:'rgba(255,255,255,.9)', fontWeight:600, textAlign:'right' };

export default function PriceHistorySection({ listing, onList, onSignupClick }) {
  const { OriginalListPrice, ListPrice, StandardStatus } = listing;
  const isSold  = StandardStatus === 'Closed';
  const listed  = listedDate(listing);
  const days    = isSold ? null : daysListed(listing);
  const change  = OriginalListPrice && ListPrice ? ListPrice - OriginalListPrice : 0;

  return (
    <div style={{ background:'#161719', borderRadius:12, border:'1px solid rgba(255,255,255,.08)', marginBottom:14, padding:'16px 18px' }}>
      <h2 style={{ fontSize:15, fontWeight:600, color:'#fff', margin:'0 0 6px' }}>Listing timeline</h2>
      {listed && <div style={row}><span style={key}>Listed</span><span style={val}>{listed}</span></div>}
      {days != null && <div style={row}><span style={key}>Time on the market</span><span style={val}>{days === 0 ? 'Listed today' : `${days} day${days === 1 ? '' : 's'}`}</span></div>}
      {!isSold && change !== 0 && <div style={row}><span style={key}>Original asking price</span><span style={val}>{fmt(OriginalListPrice)}</span></div>}
      {!isSold && ListPrice > 0 && <div style={row}><span style={key}>Asking price now</span><span style={val}>{fmt(ListPrice)}{change !== 0 && <span style={{ fontWeight:400, color:'rgba(255,255,255,.55)' }}> ({change < 0 ? 'down' : 'up'} {fmt(Math.abs(change))})</span>}</span></div>}

      <div style={{ marginTop:16, padding:'14px 16px', background:'rgba(0,180,168,.08)', borderRadius:8, display:'flex', flexWrap:'wrap', gap:12, alignItems:'center', justifyContent:'space-between' }}>
        <span style={{ fontSize:13, color:'rgba(255,255,255,.8)' }}><strong>Coming soon:</strong> sold prices and analysis</span>
        {onList
          ? <span style={{ fontSize:13, color:'#00B4A8', fontWeight:600 }}>You're on the early-access list</span>
          : <button onClick={onSignupClick} style={{ minHeight:44, padding:'0 18px', borderRadius:8, border:'none', background:'#00B4A8', color:'#06201E', fontSize:13, fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>Join the early-access list</button>}
      </div>
    </div>
  );
}
