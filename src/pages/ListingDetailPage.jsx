// src/pages/ListingDetailPage.jsx — Propedia full intelligence detail page v3

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { listingMeta, SITE } from '../../lib/seo.js';
import AvailableButton from '../components/AvailableButton.jsx';
import ListingCard from '../components/ListingCard.jsx';
import PriceHistorySection from '../components/PriceHistorySection.jsx';
import VOWSignupWall from '../components/VOWSignupWall.jsx';
import Signal from '../components/Signal.jsx';
import { TourSheet } from '../components/TourBar.jsx';
import PriceSqFt from '../components/PriceSqFt.jsx';
import { useCompare, getVOWSession } from '../hooks/useListings.js';
import ListingNotice from '../components/ListingNotice.jsx';
import { formatPrice, formatAddress, propertyTypeLabel, mortgagePayment } from '../utils/format.js';
import '../styles/listings.css';

let _mapboxToken = null;
async function getMapboxToken() {
  if (_mapboxToken) return _mapboxToken;
  try { const r = await fetch('/api/maptoken'); if (r.ok) { const d = await r.json(); _mapboxToken = d.token || null; } } catch {}
  return _mapboxToken;
}

const card = { borderTop:'1px solid var(--line)', padding:'28px 0' };
const sh   = { fontFamily:'var(--serif)', fontWeight:700, fontSize:22, lineHeight:1.2, color:'var(--ink)', marginBottom:16 };
const fmtM = n => '$' + Math.round(n).toLocaleString() + '/mo';
const fmt  = p => '$' + Math.round(p).toLocaleString('en-CA');
const BG   = ['#F7F1E6'];

// Monthly cost calculator. Every figure comes from the visitor: we don't suggest a
// rate, rental income or running costs, because those vary by buyer and by home.
function Calculator({ price }) {
  const minDown = Math.ceil(price < 500000 ? price*0.05 : price < 1500000 ? 25000+(price-500000)*0.10 : price*0.20);
  const [down,  setDown]  = useState(String(Math.round(price*0.20)));
  const [rate,  setRate]  = useState('');
  const [amort, setAmort] = useState(25);
  const [costs, setCosts] = useState({ tax:'', ins:'', fees:'', util:'' });
  const num = v => Math.max(0, parseFloat(v) || 0);
  const downAmt  = Math.min(num(down), price);
  const downPct  = price ? downAmt/price*100 : 0;
  const r        = num(rate);
  const rateOk   = r > 0 && r <= 25;
  const mortgage = downAmt >= price ? 0 : rateOk ? mortgagePayment(price-downAmt, r, amort) : null;
  const extras   = Object.values(costs).reduce((s,v)=>s+num(v), 0);
  const tooLow   = downAmt < minDown;
  const inp = { width:'100%', height:44, boxSizing:'border-box', background:'#fff', border:'1px solid var(--border-md)', borderRadius:10, padding:'0 12px', fontSize:16, color:'var(--ink)', fontFamily:'inherit' };
  const lbl = { fontSize:15, color:'var(--text-2)', display:'block', marginBottom:5 };
  const field = (id, label, value, set, ph) => (
    <div key={id}><label htmlFor={id} style={lbl}>{label}</label>
      <input id={id} type="number" inputMode="decimal" min="0" value={value} placeholder={ph} onChange={e=>set(e.target.value)} style={inp}/></div>
  );
  return (
    <div style={card}>
      <h2 style={sh}>Monthly cost calculator</h2>
      <div style={{ display:'flex', gap:6, marginBottom:12, flexWrap:'wrap' }}>
        {[5,10,15,20,25].map(p => { const on = Math.abs(downPct-p) < 0.05; return (
          <button key={p} type="button" onClick={()=>setDown(String(Math.round(price*p/100)))} aria-pressed={on} aria-label={`${p}% down`} style={{ flex:'1 0 52px', minHeight:40, border:`1.5px solid ${on?'#0F4C5C':'var(--line)'}`, borderRadius:20, fontSize:15, fontWeight:600, cursor:'pointer', fontFamily:'inherit', background:on?'#0F4C5C':'transparent', color:on?'#fff':'var(--text-2)' }}>{p}%</button>
        ); })}
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))', gap:12 }}>
        {field('calc-down', `Down payment ($), ${downPct.toFixed(1)}%`, down, setDown)}
        {field('calc-rate', 'Your mortgage rate (%)', rate, setRate, 'From your lender')}
        <div><label htmlFor="calc-amort" style={lbl}>Amortization</label>
          <select id="calc-amort" value={amort} onChange={e=>setAmort(+e.target.value)} style={inp}>
            {[15,20,25,30].map(y=><option key={y} value={y}>{y} years</option>)}
          </select></div>
      </div>
      {tooLow && <p style={{ fontSize:15, color:'#14213D', margin:'10px 0 0', lineHeight:1.5 }}>The usual minimum down payment on a {fmt(price)} home is {fmt(minDown)} ({(minDown/price*100).toFixed(1)}%). Please confirm with your lender.</p>}
      <p style={{ ...lbl, margin:'16px 0 8px' }}>Other monthly costs, if you know them (optional)</p>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(130px,1fr))', gap:12 }}>
        {[['tax','Property tax ($)'],['ins','Home insurance ($)'],['fees','Condo fees or upkeep ($)'],['util','Utilities ($)']].map(([k,l]) =>
          field(`calc-${k}`, l, costs[k], v=>setCosts(c=>({ ...c, [k]:v }))))}
      </div>
      <div style={{ borderTop:'1px solid var(--line)', marginTop:16, paddingTop:14 }} aria-live="polite">
        {mortgage == null
          ? <p style={{ fontSize:15, color:'var(--text-2)', margin:0 }}>Enter your mortgage rate to see the monthly cost.</p>
          : <>
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:15, color:'var(--text-2)', marginBottom:6 }}><span>Mortgage payment</span><span>{fmtM(mortgage)}</span></div>
              {extras > 0 && <div style={{ display:'flex', justifyContent:'space-between', fontSize:15, color:'var(--text-2)', marginBottom:6 }}><span>Other costs you entered</span><span>{fmtM(extras)}</span></div>}
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'baseline', fontWeight:600 }}><span style={{ fontSize:15 }}>Monthly cost</span><span style={{ fontSize:22 }}>{fmtM(mortgage+extras)}</span></div>
            </>}
      </div>
      <p style={{ fontSize:15, color:'var(--text-2)', margin:'12px 0 0', lineHeight:1.6 }}>
        Based only on the numbers you enter. Assumes a fixed rate compounded twice a year. {downPct < 20 ? 'With less than 20% down, mortgage default insurance is usually added and is not included here. ' : ''}Not financial advice.
      </p>
    </div>
  );
}


function PropertyMap({ listing }) {
  const lat=listing.Latitude, lng=listing.Longitude;
  const [mapUrl, setMapUrl] = React.useState(null);
  React.useEffect(() => {
    if (!lat || !lng) return;
    getMapboxToken().then(tok => {
      if (tok) setMapUrl(`https://api.mapbox.com/styles/v1/mapbox/light-v11/static/pin-s+0F4C5C(${lng},${lat})/${lng},${lat},14,0/800x280?access_token=${tok}`);
    });
  }, [lat, lng]);
  return (
    <div style={card}>
      <h2 style={sh}>Location</h2>
      {/* No map picture is shown unless TRREB gives real coordinates */}
      {mapUrl && <img src={mapUrl} alt={`Map showing ${formatAddress(listing)}`} style={{ width:'100%', height:240, objectFit:'cover', display:'block', borderRadius:10, marginBottom:10 }} loading="lazy"/>}
      <p style={{ fontSize:15, color:'var(--text-2)', margin:'0 0 10px' }}>{formatAddress(listing)}</p>
      <a href={`https://www.google.com/maps/search/${encodeURIComponent([listing.UnparsedAddress, listing.City, listing.PostalCode].filter(Boolean).join(', '))}`}
        target="_blank" rel="noopener noreferrer"
        style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:44, borderRadius:10, textDecoration:'none', background:'#fff', border:'1.5px solid #0F4C5C', color:'#0F4C5C', fontSize:15, fontWeight:600 }}>
        See schools, transit and shops on Google Maps
      </a>
    </div>
  );
}

function KeyFacts({ listing }) {
  const rows = [
    ['Bedrooms',       listing.BedroomsTotal || null],
    ['Bathrooms',      listing.BathroomsTotalInteger || null],
    ['Type',           propertyTypeLabel(listing.PropertySubType)],
    ['Size',           listing.LivingAreaRange ? `${listing.LivingAreaRange} sq ft` : null],
    ['Parking',        listing.ParkingTotal ? `${listing.ParkingTotal} space${listing.ParkingTotal === 1 ? '' : 's'}` : null],
    ['Year built',     listing.YearBuilt || null],
    ['Status',         listing.StandardStatus === 'Closed' ? (listing.TransactionType === 'For Lease' ? 'Leased' : 'Sold') : listing.StandardStatus],
    ['MLS® number',    listing.ListingId || listing.ListingKey],
  ].filter(([,v]) => v);
  if (!rows.length) return null;
  return (
    <div className="rail-facts">
      <h2 className="sr">Key facts</h2>
      {rows.map(([l,v])=>(
        <div key={l} style={{ display:'flex', justifyContent:'space-between', gap:10, padding:'6px 0', borderBottom:'1px solid var(--line)', fontSize:15 }}>
          <span style={{ color:'var(--text-2)' }}>{l}</span>
          <span style={{ fontWeight:600, textAlign:'right' }}>{v}</span>
        </div>
      ))}
    </div>
  );
}

// Sold homes: the sold price and date are VOW data, so they are never shown here.
function SoldSummaryCard({ address, isLease }) {
  const msg = encodeURIComponent(`Hi Anirudha, I saw ${address} on Propedia.ca. It has ${isLease ? 'been leased' : 'sold'}. Can you help me find similar homes?`);
  return (
    <div style={{ ...card, borderTop:0 }}>
      <h2 style={{ fontSize:16, fontWeight:600, margin:'0 0 6px' }}>{isLease ? 'This home has been leased' : 'This home has sold'}</h2>
      <p style={{ fontSize:15, color:'var(--text-2)', lineHeight:1.6, margin:'0 0 14px' }}>{isLease ? 'Message us and we can help you find similar homes for lease.' : "Sold prices aren't shown on Propedia yet. Message us and we can help you find similar homes for sale."}</p>
      <a href={`https://wa.me/16478035288?text=${msg}`} target="_blank" rel="noopener noreferrer"
        style={{ display:'inline-flex', alignItems:'center', minHeight:44, padding:'0 18px', borderRadius:10, background:'#0F4C5C', color:'#fff', fontSize:15, fontWeight:700, textDecoration:'none' }}>
        Ask about similar homes
      </a>
    </div>
  );
}

export default function ListingDetailPage() {
  const { listingKey } = useParams();
  const navigate = useNavigate();
  const { saved: picks, full, toggleSave, isSaved } = useCompare();
  const [tourOpen, setTourOpen] = useState(false);
  const [listing,      setListing]      = useState(null);
  const [photos,       setPhotos]       = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState(null);
  const [photoIdx,     setPhotoIdx]     = useState(0);
  const [lightbox,     setLightbox]     = useState(false);
  const [similar,      setSimilar]      = useState([]);
  const [hasVOW,       setHasVOW]       = useState(() => getVOWSession());
  const [vowOpen,      setVowOpen]      = useState(false);

  useEffect(() => {
    if (!listingKey) return;
    setLoading(true); setError(null);
    fetch(`/api/listing?listingKey=${encodeURIComponent(listingKey)}`)
      .then(r=>r.ok?r.json():Promise.reject(r.status))
      .then(d=>{ setListing(d.listing); window.scrollTo({ top:0, behavior:'instant' }); })
      .catch(code=>setError(code===404||code===403 ? 'gone' : 'down'))
      .finally(()=>setLoading(false));
  }, [listingKey]);

  useEffect(() => {
    if (!listingKey) return;
    fetch(`/api/photos?listingKey=${encodeURIComponent(listingKey)}`)
      .then(r=>r.ok?r.json():null)
      .then(d=>d&&setPhotos(d.photos||[]))
      .catch(()=>null);
  }, [listingKey]);

  useEffect(() => {
    if (!listing) return undefined;
    document.title = listingMeta(listing).title;
    return () => { document.title = SITE.title; };
  }, [listing]);

  useEffect(() => {
    if (!listing) return;
    const params = new URLSearchParams({
      city:    listing.City            || '',
      type:    listing.PropertySubType || '',
      price:   listing.ListPrice       || '',
      exclude: listing.ListingKey      || '',
      tx:      listing.TransactionType || 'For Sale',
      limit:   '4',
    });
    fetch(`/api/similar?${params}`)
      .then(r=>r.ok?r.json():null)
      .then(d=>d&&setSimilar(d.listings||[]))
      .catch(()=>null);
  }, [listing]);

  if (loading) return (
    <div style={{ background:'#fff', minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'var(--sans)', color:'var(--ink)' }}>
      <div style={{ textAlign:'center' }}>
        <i className="ti ti-loader-2" style={{ fontSize:32, display:'block', marginBottom:12, opacity:.5, animation:'spin 1s linear infinite' }}/>
        <p style={{ color:'var(--text-2)', fontSize:15 }}>Loading listing…</p>
      </div>
      <style>{`@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  if (error||!listing) return (
    <>
      <header className="mp-nav"><Link to="/" className="wordmark">Propedia</Link></header>
      <div className="listings-empty" style={{ paddingTop:96 }}>
        <i className="listings-empty__icon ti ti-home-off" aria-hidden="true"/>
        <h2>{error === 'down' ? "This home could not load" : "This home isn't available"}</h2>
        <p>{error === 'down' ? 'Please try again in a minute.' : 'It may have been sold, leased or taken off the market.'}</p>
        <Link to="/" className="reset-btn" style={{ display:'inline-flex', alignItems:'center' }}>Browse homes</Link>
      </div>
    </>
  );

  const address = formatAddress(listing);
  const saved   = isSaved(listing.ListingKey);
  const isLease = listing.TransactionType === 'For Lease';
  const isSold  = listing.StandardStatus === 'Closed';
  const closedLabel = isLease ? 'Leased' : 'Sold';
  const currentPhoto = photos[photoIdx]?.large || photos[photoIdx]?.url || null;
  const photoCount   = photos.length;

  return (
    <div style={{ background:'#fff', minHeight:'100vh', fontFamily:'var(--sans)', color:'var(--ink)', fontSize:15, lineHeight:1.5 }}>
      <style>{`
        @keyframes spin { from{transform:rotate(0)} to{transform:rotate(360deg)} }
        .detail-grid { display:grid; grid-template-columns:minmax(0,1fr) 300px; gap:24px 32px; margin-top:20px; }
        .mobile-cta  { display:none; }
        .detail-right { grid-column:2; grid-row:1; }
        .detail-main { grid-column:1; grid-row:1; }
        .detail-stick { position:sticky; top:84px; }
        @media(max-width:768px){
          .detail-grid  { grid-template-columns:minmax(0,1fr) !important; }
          .detail-right, .detail-main { grid-column:1; grid-row:auto; }
          .detail-stick { position:static; }
          .mobile-cta .available-btn { width:auto; }
          .detail-right > * { width:100%; }
          .detail-hero  { height:260px !important; }
          .intel-strip  { display:none !important; }
          .mobile-cta   { display:flex !important; }
          .similar-grid { grid-template-columns:repeat(2,1fr) !important; }
        }
        @media(max-width:480px){
          /* Prevent iOS auto-zoom on number input focus (must be >= 16px) */
          input[type="number"] { font-size: 16px !important; }
          /* Similar properties: 1 col on smallest phones */
          .similar-grid { grid-template-columns:1fr !important; }
          /* "View all photos" button — touch-friendly height */
          .view-all-photos-btn { min-height:44px !important; padding:0 16px !important; }
        }
      `}</style>

      {/* Nav */}
      <header className="mp-nav">
        <Link to="/" className="wordmark">Propedia</Link>
        <button className="mp-nav__link" onClick={()=>navigate(-1)}>← Back<span className="wide-only"> to homes</span></button>
        {picks.length > 0 && <button className="mp-nav__filters active" style={{ marginLeft:'auto' }} onClick={()=>setTourOpen(true)}>My tour ({picks.length})</button>}
      </header>

      {/* Mobile bottom CTA */}
      <div className="mobile-cta" style={{ position:'fixed', bottom:0, left:0, right:0, zIndex:300, background:'#fff', borderTop:'1px solid var(--line)', padding:'10px 16px', gap:10, alignItems:'center' }}>
        <div style={{ flex:1 }}>
          <div style={{ fontSize:16, fontWeight:600 }}>
            {isSold ? <span style={{ color:'#B42318' }}>{closedLabel}</span> : fmt(listing.ListPrice)}
          </div>
          <div style={{ fontSize:15, color:'var(--text-2)' }}>{listing.BedroomsTotal}bd · {listing.BathroomsTotalInteger}ba</div>
        </div>
        {!isSold && <AvailableButton listing={listing}/>}
      </div>

      <div style={{ maxWidth:1140, margin:'0 auto', padding:'0 14px 80px' }}>

        {/* Hero */}
        <div>
          <div className="detail-hero" style={{ position:'relative', height:400, background:BG[photoIdx%BG.length], overflow:'hidden' }}>
            {currentPhoto
              ? <img src={currentPhoto} alt={address} style={{ width:'100%', height:'100%', objectFit:'cover' }} loading="eager"/>
              : <div style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center' }}><i className="ti ti-building-estate" style={{ fontSize:96, color:'rgba(255,255,255,.06)' }}/></div>
            }
            {photoCount>1 && <>
              <button onClick={()=>setPhotoIdx(i=>(i-1+photoCount)%photoCount)} style={{ position:'absolute', left:0, top:0, bottom:0, width:52, background:'rgba(0,0,0,0)', border:'none', color:'rgba(255,255,255,0)', fontSize:26, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', transition:'background .2s,color .2s' }} onMouseEnter={e=>{e.currentTarget.style.background='rgba(0,0,0,.4)';e.currentTarget.style.color='rgba(255,255,255,.9)'}} onMouseLeave={e=>{e.currentTarget.style.background='rgba(0,0,0,0)';e.currentTarget.style.color='rgba(255,255,255,0)'}}>‹</button>
              <button onClick={()=>setPhotoIdx(i=>(i+1)%photoCount)} style={{ position:'absolute', right:0, top:0, bottom:0, width:52, background:'rgba(0,0,0,0)', border:'none', color:'rgba(255,255,255,0)', fontSize:26, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', transition:'background .2s,color .2s' }} onMouseEnter={e=>{e.currentTarget.style.background='rgba(0,0,0,.4)';e.currentTarget.style.color='rgba(255,255,255,.9)'}} onMouseLeave={e=>{e.currentTarget.style.background='rgba(0,0,0,0)';e.currentTarget.style.color='rgba(255,255,255,0)'}}>›</button>
            </>}
            <div style={{ position:'absolute', top:14, left:14, display:'flex', gap:8 }}>
              <span style={{ fontSize:15, fontWeight:700, padding:'4px 11px', borderRadius:6, background:isSold?'var(--ink)':isLease?'var(--gold)':'#0F4C5C', color:isLease&&!isSold?'var(--ink)':'#fff' }}>{isSold?closedLabel:listing.TransactionType}</span>
              {!isSold&&listing.OriginalListPrice>listing.ListPrice&&<span style={{ fontSize:15, fontWeight:700, padding:'4px 11px', borderRadius:6, background:'var(--gold-lt)', color:'var(--ink)' }}>Price reduced {fmt(listing.OriginalListPrice-listing.ListPrice)}</span>}
            </div>
            {photoCount>0&&<button onClick={()=>setLightbox(true)} className="view-all-photos-btn" style={{ position:'absolute', bottom:12, right:12, minHeight:44, padding:'0 16px', background:'rgba(20,33,61,.86)', border:'1px solid rgba(255,255,255,.18)', borderRadius:10, color:'#fff', fontWeight:600, fontSize:15, cursor:'pointer', fontFamily:'inherit', display:'flex', alignItems:'center', gap:5 }}>
              <i className="ti ti-camera" style={{ fontSize:14 }}/>View all {photoCount} photos
            </button>}
            <div style={{ position:'absolute', bottom:18, left:16, display:'flex', gap:6 }}>
              {Array.from({ length:Math.min(photoCount,8) }).map((_,i)=>(
                <div key={i} onClick={()=>setPhotoIdx(i)} style={{ width:photoIdx===i?22:7, height:7, borderRadius:6, background:photoIdx===i?'#0F4C5C':'rgba(255,255,255,.35)', cursor:'pointer', transition:'all .25s' }}/>
              ))}
            </div>
          </div>
          {photoCount>0&&(
            <div style={{ display:'flex', gap:6, padding:'10px 12px', background:'#fff', overflowX:'auto', scrollbarWidth:'thin', borderBottom:'1px solid var(--line)' }}>
              {photos.map((m,i)=>(
                <div key={i} onClick={()=>setPhotoIdx(i)} style={{ flexShrink:0, width:88, height:58, background:BG[i%BG.length], borderRadius:6, cursor:'pointer', border:`2px solid ${photoIdx===i?'#0F4C5C':'transparent'}`, overflow:'hidden', position:'relative', transition:'border-color .2s' }}>
                  {m.url&&<img src={m.tiny||m.url} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} loading="lazy"/>}
                  {photoIdx===i&&<div style={{ position:'absolute', bottom:0, left:0, right:0, height:3, background:'#0F4C5C' }}/>}
                </div>
              ))}
            </div>
          )}
        </div>


        {/* Two column */}
        <div className="detail-grid">
          {/* RIGHT */}
          <div className="detail-right"><div className="detail-stick">

            <div className="rail-box">
              {isSold ? (
                <>
                  <div className="serif" style={{ fontSize:26, color:'#B42318', marginBottom:4 }}>{closedLabel}</div>
                  <h1 className="rail-address">{address.split(', ')[0]}<span>{address.split(', ').slice(1).join(', ')}</span></h1>
                </>
              ) : (
                <>
                  <div className="serif" style={{ fontSize:34, marginBottom:4 }}>{fmt(listing.ListPrice)}{isLease && <span style={{ fontSize:15, fontFamily:'var(--sans)', fontWeight:400 }}>/month</span>}</div>
                  <h1 className="rail-address">{address.split(', ')[0]}<span>{address.split(', ').slice(1).join(', ')}</span></h1>
                  <AvailableButton listing={listing}/>
                </>
              )}
              {!isSold && <>
                <button className="available-btn available-btn--quiet" style={{ marginTop:10 }} aria-pressed={saved} onClick={()=>toggleSave(listing)}>
                  <i className={`ti ${saved?'ti-check':'ti-plus'}`} aria-hidden="true"/>{saved?'In your tour':'Add to my tour'}
                </button>
                {full && <p role="alert" style={{ fontSize:15, marginTop:8 }}>10 homes is the most for one tour. Remove one to add this home.</p>}
                {picks.length > 0 && <button className="tour-bar__quiet" style={{ width:'100%' }} onClick={()=>setTourOpen(true)}>Book a tour of {picks.length} home{picks.length===1?'':'s'}</button>}
              </>}
            </div>
            <KeyFacts listing={listing}/>
          </div></div>

          {/* LEFT */}
          <div className="detail-main">
            {isSold && <SoldSummaryCard address={address} isLease={isLease}/>}

            {/* What the home is comes first, then the numbers */}
            <div style={{ ...card, borderTop:0 }}>
              {listing.PublicRemarks && <>
                <h2 style={sh}>About this home</h2>
                <p style={{ fontSize:16, color:'var(--ink)', lineHeight:1.7, marginBottom:16, maxWidth:'72ch', whiteSpace:'pre-line' }}>{listing.PublicRemarks}</p>
              </>}
              <p style={{ fontSize:15, color:'var(--text-2)' }}>Listed by <strong style={{ color:'var(--ink)' }}>{listing.ListOfficeName||'—'}</strong> · MLS® {listing.ListingId||listing.ListingKey}</p>
            </div>

            {!isSold && <Signal listing={listing}/>}
            {!isSold&&!isLease&&<PriceSqFt listing={listing}/>}
            {!isSold&&!isLease&&listing.ListPrice>0&&<Calculator key={listing.ListingKey} price={listing.ListPrice}/>}
            <PropertyMap listing={listing}/>
          </div>
        </div>

        <PriceHistorySection
          listing={listing}
          onList={hasVOW}
          onSignupClick={() => setVowOpen(true)}
        />

        {/* Similar Properties */}
        {similar.length > 0 && (
          <div style={{ marginTop:24 }}>
            <h2 style={sh}>Similar homes</h2>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:10 }} className="similar-grid">
              {similar.map(l => (
                <ListingCard key={l.ListingKey} listing={l} isSaved={isSaved(l.ListingKey)} onSave={()=>toggleSave(l)}/>
              ))}
            </div>
          </div>
        )}

        {/* Bottom CTA */}
        <div className="detail-end">
          {isSold ? (
            <>
              <div className="serif" style={{ fontSize:26, marginBottom:6 }}>Looking for similar properties?</div>
              <div style={{ fontSize:15, color:'var(--text-2)', marginBottom:18 }}>This property has {isLease ? 'been leased' : 'sold'}. Message us to find similar homes.</div>
            </>
          ) : (
            <>
              <div className="serif" style={{ fontSize:26, marginBottom:6 }}>Want to see this home?</div>
              <div style={{ fontSize:15, color:'var(--text-2)', marginBottom:18 }}>Book a showing at {address}</div>
              <AvailableButton listing={listing}/>
            </>
          )}
        </div>
        <p style={{ fontSize:15, color:'var(--text-2)', marginTop:16, lineHeight:1.6 }}>Data by TRREB through PropTx. <ListingNotice/> IDX #1860304 · MLS® and REALTOR® are trademarks of CREA · Propedia operated by Anirudha Warhadpande, Salesperson, HomeLife Miracle Realty Ltd., Brokerage · RECO #6011384 · <a href="/anirudha" style={{ textDecoration:'underline' }}>About Anirudha</a> · <a href="/privacy" style={{ textDecoration:'underline' }}>Privacy</a> · <a href="/terms" style={{ textDecoration:'underline' }}>Terms</a></p>
      </div>

      {tourOpen && <TourSheet homes={picks} onRemove={toggleSave} onClose={()=>setTourOpen(false)}/>}

      {/* Lightbox */}
      {lightbox && <Lightbox photos={photos} startIdx={photoIdx} onClose={()=>setLightbox(false)}/>}

      {/* VOW modal (triggered from Price History section) */}
      {vowOpen && (
        <VOWSignupWall
          listingKey={listing.ListingKey}
          listingAddress={address}
          onSuccess={() => { setHasVOW(true); setVowOpen(false); }}
          onDismiss={() => setVowOpen(false)}
        />
      )}
    </div>
  );
}

function Lightbox({ photos, startIdx, onClose }) {
  const [idx, setIdx] = useState(startIdx);
  const total = photos.length;
  const prev = () => setIdx(i => (i - 1 + total) % total);
  const next = () => setIdx(i => (i + 1) % total);

  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, []);

  const touchStart = React.useRef(null);
  const onTouchStart = e => { touchStart.current = e.touches[0].clientX; };
  const onTouchEnd   = e => {
    if (touchStart.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStart.current;
    if (Math.abs(dx) > 40) dx < 0 ? next() : prev();
    touchStart.current = null;
  };

  const url = photos[idx]?.large || photos[idx]?.url;

  return (
    <div
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      style={{ position:'fixed', inset:0, zIndex:1000, background:'#0C0D10', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center' }}
    >
      {/* Close */}
      <button onClick={onClose} style={{ position:'absolute', top:16, right:16, width:40, height:40, borderRadius:'50%', border:'1px solid rgba(255,255,255,.18)', background:'rgba(255,255,255,.08)', color:'#fff', fontSize:20, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', zIndex:2 }}>
        <i className="ti ti-x"/>
      </button>

      {/* Photo */}
      <div style={{ flex:1, width:'100%', display:'flex', alignItems:'center', justifyContent:'center', padding:'60px 70px' }}>
        {url
          ? <img key={idx} src={url} alt={`Photo ${idx+1}`} style={{ maxWidth:'100%', maxHeight:'100%', objectFit:'contain', borderRadius:6, animation:'lb-fade .18s ease' }}/>
          : <i className="ti ti-photo-off" style={{ fontSize:64, color:'rgba(255,255,255,.66)' }}/>
        }
      </div>

      {/* Prev / Next */}
      {total > 1 && <>
        <button onClick={prev} style={{ position:'absolute', left:10, top:'50%', transform:'translateY(-50%)', width:44, height:44, borderRadius:'50%', border:'1px solid rgba(255,255,255,.15)', background:'rgba(255,255,255,.08)', color:'#fff', fontSize:22, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}>‹</button>
        <button onClick={next} style={{ position:'absolute', right:10, top:'50%', transform:'translateY(-50%)', width:44, height:44, borderRadius:'50%', border:'1px solid rgba(255,255,255,.15)', background:'rgba(255,255,255,.08)', color:'#fff', fontSize:22, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}>›</button>
      </>}

      {/* Counter */}
      <div style={{ position:'absolute', bottom:20, left:'50%', transform:'translateX(-50%)', fontSize:13, color:'rgba(255,255,255,.66)', background:'rgba(0,0,0,.5)', padding:'5px 14px', borderRadius:20 }}>
        {idx + 1} / {total}
      </div>

      <style>{`@keyframes lb-fade { from { opacity:0; } to { opacity:1; } }`}</style>
    </div>
  );
}