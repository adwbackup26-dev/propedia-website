// src/components/ListingCard.jsx — dark photo-first card with carousel

import React, { useState, useEffect, useRef, useCallback, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import AvailableButton from './AvailableButton.jsx';
import { formatPrice, formatAddress, formatCityLine, daysListed,
         propertyTypeLabel } from '../utils/format.js';

export function ListingCardSkeleton() {
  return (
    <div className="listing-card" style={{ pointerEvents:'none' }}>
      <div className="skeleton" style={{ paddingTop:'64%' }}/>
      <div style={{ padding:'13px 14px' }}>
        <div className="skeleton" style={{ height:14, width:'50%', borderRadius:4, marginBottom:10 }}/>
        <div className="skeleton" style={{ height:11, width:'75%', borderRadius:4, marginBottom:7 }}/>
        <div className="skeleton" style={{ height:11, width:'55%', borderRadius:4 }}/>
      </div>
    </div>
  );
}

const ListingCard = memo(function ListingCard({ listing, isSaved, onSave, listView = false }) {
  const navigate = useNavigate();
  const [photoIdx, setPhotoIdx] = useState(0);
  const [photos, setPhotos] = useState([]);
  const [loadingPhotos, setLoadingPhotos] = useState(true);

  // ── Fetch photos from /api/photos endpoint ──────────────────────────
  useEffect(() => {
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
  }, [listing.ListingKey]);

  const photo     = photos[photoIdx]?.thumb || photos[photoIdx]?.url || null;
  const photoCount = photos.length;

  const price      = listing.ListPrice;
  const address    = formatAddress(listing);
  // "12 Test Cres, Milton, ON L9T 1A1" is shown on two lines, so the city appears once
  const comma      = address.indexOf(', ');
  const street     = comma > 0 ? address.slice(0, comma) : address;
  const cityLine   = comma > 0 ? address.slice(comma + 2) : formatCityLine(listing);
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
  const handleSave = useCallback(e => { e.stopPropagation(); onSave?.(listing); }, [onSave, listing]);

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
    <article
      className={`listing-card${listView ? ' listing-card--list' : ''}`}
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
        <span style={{ position:'absolute', top:10, left:10, fontSize:12, fontWeight:700, padding:'3px 9px', borderRadius:4, background: isLease ? 'var(--gold)' : '#0F4C5C', color: isLease ? 'var(--ink)' : '#fff' }}>
          {listing.TransactionType}
        </span>

        {/* DOM badge */}
        {dom !== null && dom !== undefined && (
          <span style={{ position:'absolute', top:14, right:52, fontSize:12, fontWeight:600, padding:'3px 7px', borderRadius:4, background:'rgba(0,0,0,.55)', color:'rgba(255,255,255,.85)' }}>
            {dom === 0 ? 'New' : `${dom} day${dom === 1 ? '' : 's'}`}
          </span>
        )}

        {/* Photo count */}
        {photoCount > 1 && (
          <span style={{ position:'absolute', bottom:10, right:10, fontSize:12, padding:'3px 7px', borderRadius:4, background:'rgba(0,0,0,.55)', color:'rgba(255,255,255,.6)' }}>
            {photoIdx + 1} / {photoCount}
          </span>
        )}

        {/* Save to Compare */}
        <button onClick={handleSave}
          style={{ position:'absolute', top:8, right:8, width:36, height:36, borderRadius:'50%', border:'none', background: isSaved ? 'var(--teal)' : '#fff', color: isSaved ? '#fff' : 'var(--teal)', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', transition:'all .15s' }}
          title={isSaved ? 'Remove from compare' : 'Save to compare'} aria-label={isSaved ? 'Remove' : 'Save to compare'} aria-pressed={isSaved}>
          <i className={`ti ${isSaved ? 'ti-check' : 'ti-plus'}`} style={{ fontSize:12 }} aria-hidden="true"/>
        </button>
      </div>

      {/* ── Card body ─────────────────────────────────────────────────── */}
      <div className="card-body">
        {/* Price */}
        <div className="card-price">
          {formatPrice(price)}
          {isLease && <span style={{ fontSize:12, fontWeight:400, color:'var(--text-4)' }}>/mo</span>}
        </div>

        <p className="card-street">{street}</p>
        <p className="card-city">{cityLine}</p>

        <div className="card-specs">
          {listing.BedroomsTotal > 0 && <span><i className="ti ti-bed" aria-hidden="true"/>{listing.BedroomsTotal} bed</span>}
          {listing.BathroomsTotalInteger > 0 && <span><i className="ti ti-bath" aria-hidden="true"/>{listing.BathroomsTotalInteger} bath</span>}
          {listing.LivingAreaRange && <span><i className="ti ti-ruler-measure" aria-hidden="true"/>{listing.LivingAreaRange} sq ft</span>}
          <span><i className="ti ti-home" aria-hidden="true"/>{subType}</span>
        </div>

        <AvailableButton listing={listing} compact={listView} quiet/>
      </div>

      {/* ── Compliance ─────────────────────────────────────────────────── */}
      <footer className="card-foot">
        <span style={{ fontSize:12, color:'var(--text-4)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', minWidth:0, paddingRight:10 }}>
          {listing.ListAgentFullName
            ? `${listing.ListAgentFullName} · ${listing.ListOfficeName || ''}`
            : listing.ListOfficeName || ''}
        </span>
        <span style={{ fontSize:12, color:'var(--text-4)', flexShrink:0 }}>
          MLS® {listing.ListingId || listing.ListingKey}
        </span>
      </footer>
    </article>
  );
});

export default ListingCard;
