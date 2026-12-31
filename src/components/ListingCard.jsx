// src/components/ListingCard.jsx — dark photo-first card with carousel

import React, { useState, useEffect, useRef, useCallback, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import SelectButton from './SelectButton.jsx';
import { bedsText, formatPrice, formatAddress, formatCityLine, daysListed,
         propertyTypeLabel } from '../utils/format.js';

export function ListingCardSkeleton() {
  return (
    <div className="listing-card" style={{ pointerEvents:'none' }} aria-hidden="true">
      <div className="skeleton" style={{ paddingTop:'64%', borderRadius:12 }}/>
      <div style={{ padding:'14px 0 34px', display:'grid', gap:10 }}>
        <div className="skeleton" style={{ height:24, width:'38%', borderRadius:6 }}/>
        <div className="skeleton" style={{ height:14, width:'78%', borderRadius:6 }}/>
        <div className="skeleton" style={{ height:14, width:'60%', borderRadius:6 }}/>
      </div>
    </div>
  );
}

const ListingCard = memo(function ListingCard({ listing, isSaved, onSave, listView = false }) {
  const navigate = useNavigate();
  const [photoIdx, setPhotoIdx] = useState(0);
  const [photos, setPhotos] = useState([]);
  const [loadingPhotos, setLoadingPhotos] = useState(true);

  // Photos load when the card is close to the screen, so a page of 100 homes stays fast
  const card = useRef(null);
  const [near, setNear] = useState(() => !('IntersectionObserver' in window));
  useEffect(() => {
    if (near) return undefined;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); setNear(true); } }, { rootMargin: '600px' });
    io.observe(card.current);
    return () => io.disconnect();
  }, [near]);

  // ── Fetch photos from /api/photos endpoint ──────────────────────────
  useEffect(() => {
    if (!near) return;
    const fetchPhotos = async () => {
      try {
        setLoadingPhotos(true);
        const res = await fetch(`/api/photos?listingKey=${listing.ListingKey}`);
        if (res.ok) {
          const data = await res.json();
          setPhotos(data.photos || []);
        } else {
          setPhotos([]);
        }
      } catch (err) {
        console.error(`Failed to fetch photos for ${listing.ListingKey}:`, err);
        setPhotos([]);
      } finally {
        setLoadingPhotos(false);
      }
    };
    
    fetchPhotos();
  }, [listing.ListingKey, near]);

  const photo     = photos[photoIdx]?.thumb || photos[photoIdx]?.url || null;
  const photoCount = photos.length;

  const price      = listing.ListPrice;
  const address    = formatAddress(listing);
  // "12 Test Cres, Milton, ON L9T 1A1" is split so the card can show street and city only
  const comma      = address.indexOf(', ');
  const street     = comma > 0 ? address.slice(0, comma) : address;
  const cityLine   = comma > 0 ? address.slice(comma + 2) : formatCityLine(listing);
  const city       = cityLine.split(', ')[0];   // province and postal code are on the listing page
  const dom        = daysListed(listing);
  const subType    = propertyTypeLabel(listing.PropertySubType);
  const isLease    = listing.TransactionType === 'For Lease';

  const prevPhoto = useCallback(e => {
    e.stopPropagation();
    setPhotoIdx(i => (i - 1 + photoCount) % photoCount);
  }, [photoCount]);

  const nextPhoto = useCallback(e => {
    e.stopPropagation();
    setPhotoIdx(i => (i + 1) % photoCount);
  }, [photoCount]);

  const handleCard = useCallback(() => navigate(`/listing/${listing.ListingKey}`), [navigate, listing.ListingKey]);

  // Touch / swipe support
  const touchX = useRef(null);
  const onTouchStart = useCallback(e => { touchX.current = e.touches[0].clientX; }, []);
  const onTouchEnd   = useCallback(e => {
    if (touchX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) > 40) {
      e.preventDefault(); // prevent synthetic click → navigation after swipe
      dx < 0 ? setPhotoIdx(i => (i + 1) % photoCount) : setPhotoIdx(i => (i - 1 + photoCount) % photoCount);
    }
  }, [photoCount]);

  return (
    <article ref={card}
      className={`listing-card${listView ? ' listing-card--list' : ''}${isSaved ? ' is-picked' : ''}`}
      onClick={handleCard}
      role="button" tabIndex={0}
      onKeyDown={e => e.key === 'Enter' && handleCard()}
      aria-label={`${address} — ${formatPrice(price)}`}
    >
      {/* ── Photo ─────────────────────────────────────────────────────── */}
      <div className={`card-photo`} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} style={{
        position: 'relative',
        ...(listView ? {} : { paddingTop: '64%' }),
        background: '#F7F1E6', overflow: 'hidden', flexShrink: 0,
      }}>
        {photo ? (
          <img key={photoIdx} src={photo} alt={address}
            style={{ position:'absolute', inset:0, width:'100%', height:'100%', objectFit:'cover', animation:'card-photo-fade .25s ease' }}
            loading="lazy" decoding="async" onError={e => e.target.style.display='none'}/>
        ) : (
          <div style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center' }}>
            <i className="ti ti-building-estate" style={{ fontSize:38, color:'rgba(15,76,92,.35)' }} aria-hidden="true"/>
          </div>
        )}

        {/* Carousel arrows */}
        {photoCount > 1 && <>
          <button onClick={prevPhoto} aria-label="Previous photo"
            style={{ position:'absolute', left:0, top:0, bottom:0, width:34, background:'rgba(0,0,0,0)', border:'none', color:'rgba(255,255,255,0)', fontSize:22, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', transition:'background .2s,color .2s' }}
            onMouseEnter={e=>{e.currentTarget.style.background='rgba(0,0,0,.5)';e.currentTarget.style.color='rgba(255,255,255,.9)'}}
            onMouseLeave={e=>{e.currentTarget.style.background='rgba(0,0,0,0)';e.currentTarget.style.color='rgba(255,255,255,0)'}}>‹</button>
          <button onClick={nextPhoto} aria-label="Next photo"
            style={{ position:'absolute', right:0, top:0, bottom:0, width:34, background:'rgba(0,0,0,0)', border:'none', color:'rgba(255,255,255,0)', fontSize:22, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', transition:'background .2s,color .2s' }}
            onMouseEnter={e=>{e.currentTarget.style.background='rgba(0,0,0,.5)';e.currentTarget.style.color='rgba(255,255,255,.9)'}}
            onMouseLeave={e=>{e.currentTarget.style.background='rgba(0,0,0,0)';e.currentTarget.style.color='rgba(255,255,255,0)'}}>›</button>
        </>}

        {/* Status badge */}
        <span style={{ position:'absolute', top:10, left:10, fontSize:13, fontWeight:700, padding:'3px 9px', borderRadius:6, background: isLease ? 'var(--gold)' : '#0F4C5C', color: isLease ? 'var(--ink)' : '#fff' }}>
          {listing.TransactionType}
        </span>
        {subType && <span className="badge-type">{subType}</span>}

        {/* DOM badge */}
        {dom !== null && dom !== undefined && (
          <span className="badge-days" style={{ position:'absolute', bottom:10, left:10, fontSize:13, fontWeight:600, padding:'3px 7px', borderRadius:6, background:'rgba(0,0,0,.55)', color:'rgba(255,255,255,.85)' }}>
            {dom === 0 ? 'New' : `${dom} day${dom === 1 ? '' : 's'}`}
          </span>
        )}

        {/* Photo count */}
        {photoCount > 1 && (
          <span className="badge-count" style={{ position:'absolute', bottom:10, right:10, fontSize:13, padding:'3px 7px', borderRadius:6, background:'rgba(0,0,0,.55)', color:'rgba(255,255,255,.6)' }}>
            {photoIdx + 1} / {photoCount}
          </span>
        )}

        <SelectButton on={!!isSaved} onToggle={() => onSave?.(listing)} address={address}/>
      </div>

      {/* ── Card body: exact price, then small details, all one size.
             PropTx IDX agreement 6.3(c): brokerage on every thumbnail, same font and size as the other details. ── */}
      <div className="card-body">
        <div className="card-row">
        <p className="card-price">{formatPrice(price)}{isLease && <span className="card-mo">/mo</span>}</p>
        <p className="card-specs">
          {[
            listing.BedroomsTotal > 0 && `${bedsText(listing)} bed`,
            listing.BathroomsTotalInteger > 0 && `${listing.BathroomsTotalInteger} bath`,
            listing.LivingAreaRange && `${listing.LivingAreaRange} sq ft`,
          ].filter(Boolean).map(t => <span key={t}>{t}</span>)}
        </p>
        </div>
        <div className="card-row">
        <p className="card-street">{street}{city && `, ${city}`}</p>
        <p className="card-office">
          {listing.ListAgentFullName
            ? `${listing.ListAgentFullName} · ${listing.ListOfficeName || ''}`
            : listing.ListOfficeName || ''}
        </p>
        </div>
      </div>
    </article>
  );
});

export default ListingCard;
