import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Photo from './Photo.jsx';
import { bedsText, formatAddress, formatPrice } from '../utils/format.js';
import '../styles/comps.css';

// Marks this step in the browser's history, so Back returns to the same home in this list
const leaveFrom = key => window.history.replaceState({ ...window.history.state, usr: { ...window.history.state?.usr, comp: key } }, '');

const card = { borderTop:'1px solid var(--line)', padding:'28px 0' };
const sh   = { fontFamily:'var(--serif)', fontWeight:700, fontSize:22, lineHeight:1.2, color:'var(--ink)', marginBottom:16 };

function parseSqftMid(range) {
  if (!range) return null;
  const m = String(range).match(/(\d[\d,]*)\s*[-–]\s*(\d[\d,]*)/);
  if (m) return (parseInt(m[1].replace(/,/g,'')) + parseInt(m[2].replace(/,/g,''))) / 2;
  const n = parseInt(String(range).replace(/,/g,''));
  return isNaN(n) ? null : n;
}

const Arrow = ({ d }) => <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d}/></svg>;
const sizeText = r => `${String(r).replace(/\s+/g, '').replace(/\d+/g, n => Number(n).toLocaleString('en-CA'))} sq ft`;   // '5000 +' → '5,000+ sq ft'

export default function PriceSqFt({ listing }) {
  const cameFrom = useLocation().state?.comp;
  const [comps, setComps]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab]         = useState(cameFrom ? 'comps' : 'this'); // 'this' | 'comps'
  const list = useRef(null);
  useEffect(() => { if (cameFrom && !loading) list.current?.querySelector(`[data-key="${cameFrom}"]`)?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }); }, [loading]);

  const sqft        = parseSqftMid(listing.LivingAreaRange);
  const price       = listing.ListPrice || listing.ClosePrice;
  const thisPsf     = sqft && price ? Math.round(price / sqft) : null;

  useEffect(() => {
    const postal = listing.PostalCode;
    if (!postal) { setLoading(false); return; }
    const prefix = postal.replace(/\s/g,'').slice(0, 3);
    fetch(`/api/listings?page=1&limit=50&propertyType=Residential&transactionType=For%20Sale&postalCode=${encodeURIComponent(prefix)}`)
      .then(r => r.json())
      .then(d => {
        const withData = (d.listings || []).filter(
          l => l.LivingAreaRange && l.PropertySubType === listing.PropertySubType && (l.ListPrice || l.ClosePrice) && l.ListingKey !== listing.ListingKey
        );
        setComps(withData);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [listing.PostalCode, listing.ListingKey, listing.PropertySubType]);

  // The eight homes most like this one: how far each is in size, then in price
  const near = !thisPsf ? [] : comps.map(l => {
    const s = parseSqftMid(l.LivingAreaRange), p = l.ListPrice || l.ClosePrice;
    return { l, psf: Math.round(p / s), far: Math.abs(Math.log(s / sqft)) + Math.abs(Math.log(p / price)) };
  }).filter(c => c.psf > 0).sort((a, b) => a.far - b.far).slice(0, 8);
  const slide = by => list.current.scrollBy({ left: by * list.current.clientWidth * .8, behavior: 'smooth' });

  const compPsf = comps.map(l => {
    const s = parseSqftMid(l.LivingAreaRange);
    const p = l.ListPrice || l.ClosePrice;
    return s && p ? Math.round(p / s) : null;
  }).filter(Boolean);

  const areaAvg = compPsf.length >= 3 // too few homes makes a misleading average
    ? Math.round(compPsf.reduce((a, b) => a + b, 0) / compPsf.length)
    : null;

  const diff    = thisPsf && areaAvg ? thisPsf - areaAvg : null;
  const diffPct = diff && areaAvg    ? Math.round(diff / areaAvg * 100) : null;

  const barMax  = Math.max(thisPsf || 0, areaAvg || 0, 1);

  if (!thisPsf) {
    return (
      <div style={card}>
        <h2 style={sh}>Price per square foot</h2>
        <div style={{ fontSize:15, color:'var(--text-2)', textAlign:'center', padding:'18px 0' }}>Square footage not reported for this listing.</div>
      </div>
    );
  }

  return (
    <div style={card}>
      <h2 style={sh}>Price per square foot</h2>

      {/* Tabs */}
      <div style={{ display:'flex', gap:6, marginBottom:14 }}>
        {[['this','This property'],['comps','Comparables']].map(([key,label]) => (
          <button key={key} onClick={() => setTab(key)} style={{ height:40, padding:'0 16px', borderRadius:20, fontSize:15, fontWeight:500, cursor:'pointer', fontFamily:'inherit', border:`1.5px solid ${tab===key?'#0F4C5C':'var(--line)'}`, background:tab===key?'rgba(15,76,92,.12)':'transparent', color:tab===key?'#0F4C5C':'var(--text-2)', transition:'all .15s' }}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'this' && (
        <div>
          <div style={{ display:'flex', gap:10, marginBottom:14 }}>
            <div style={{ flex:1, background:'var(--cream)', borderRadius:10, padding:'14px 16px' }}>
              <div style={{ fontSize:15, color:'var(--text-2)', marginBottom:5 }}>This listing</div>
              <div style={{ fontSize:22, fontWeight:600, color:'#0F4C5C', marginBottom:2 }}>${thisPsf.toLocaleString()}<span style={{ fontSize:15, fontWeight:400, color:'var(--text-2)' }}>/sq ft</span></div>
              {sqft && <div style={{ fontSize:15, color:'var(--text-2)' }}>~{Math.round(sqft).toLocaleString()} sq ft (est.)</div>}
            </div>
            {areaAvg && (
              <div style={{ flex:1, background:'var(--cream)', borderRadius:10, padding:'14px 16px' }}>
                <div style={{ fontSize:15, color:'var(--text-2)', marginBottom:5 }}>Average asking, {loading?'…':compPsf.length} similar homes nearby</div>
                <div style={{ fontSize:22, fontWeight:600, color:'var(--text-2)', marginBottom:2 }}>${areaAvg.toLocaleString()}<span style={{ fontSize:15, fontWeight:400, color:'var(--text-2)' }}>/sq ft</span></div>
                {diffPct !== null && (
                  <div style={{ fontSize:15, color: diff > 0 ? '#14213D' : '#0F4C5C', fontWeight:500 }}>
                    {diff > 0 ? `+${diffPct}% vs area` : `${diffPct}% vs area`}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Visual bar comparison */}
          {areaAvg && (
            <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
              {[
                { label:'This listing', value:thisPsf, color:'#0F4C5C' },
                { label:'Area average', value:areaAvg, color:'#D9B25F' },
              ].map(({ label, value, color }) => (
                <div key={label} style={{ display:'flex', alignItems:'center', gap:10 }}>
                  <span style={{ width:104, fontSize:15, color:'var(--text-2)', flexShrink:0 }}>{label}</span>
                  <div style={{ flex:1, height:6, background:'var(--cream)', borderRadius:6, overflow:'hidden' }}>
                    <div style={{ height:'100%', width:`${Math.round(value/barMax*100)}%`, background:color, borderRadius:6, transition:'width .4s' }}/>
                  </div>
                  <span style={{ width:70, textAlign:'right', fontSize:15, fontWeight:600, color:'var(--ink)', flexShrink:0 }}>${value.toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'comps' && (
        <div>
          {loading ? (
            <div style={{ fontSize:15, color:'var(--text-2)', padding:'14px 0' }}>Loading area listings…</div>
          ) : comps.length === 0 ? (
            <div style={{ fontSize:15, color:'var(--text-2)', padding:'14px 0' }}>No nearby listings with size data found.</div>
          ) : (
            <>
              <div className="comps-top">
                <p>This home: <b>${thisPsf.toLocaleString()} a sq ft</b>. Most similar first.</p>
                <div className="comps-nav">
                  <button type="button" onClick={() => slide(-1)} aria-label="Previous homes"><Arrow d="M15 5l-7 7 7 7"/></button>
                  <button type="button" onClick={() => slide(1)} aria-label="More homes"><Arrow d="M9 5l7 7-7 7"/></button>
                </div>
              </div>
              <div className="comps" ref={list}>
                {near.map(({ l, psf }) => {
                  const gap = Math.round((psf / thisPsf - 1) * 100);
                  return (
                    <Link key={l.ListingKey} data-key={l.ListingKey} className="comp" to={`/listing/${l.ListingKey}`} onClick={() => leaveFrom(l.ListingKey)}>
                      <Photo listingKey={l.ListingKey}/>
                      <b className="comp-price">{formatPrice(l.ListPrice || l.ClosePrice)}</b>
                      <span className="comp-street">{formatAddress(l).split(', ')[0]}</span>
                      <span>{bedsText(l)} bed, {sizeText(l.LivingAreaRange)}</span>
                      <span className="comp-psf"><b>${psf.toLocaleString()} a sq ft</b>{Math.abs(gap) < 2 ? ', about the same' : `, ${Math.abs(gap)}% ${gap < 0 ? 'lower' : 'higher'}`}</span>
                      {l.ListOfficeName && <small>{l.ListOfficeName}</small>}
                    </Link>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      <p style={{ fontSize:15, color:'var(--text-2)', marginTop:10 }}>Compares asking prices of the same property type for sale in the same postal area. TRREB gives size as a range, so we use the middle of the range. These are not sold prices or an appraisal.</p>
    </div>
  );
}
