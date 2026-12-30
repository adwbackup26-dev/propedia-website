// First photo of a listing. Loads only when it scrolls into view.

import React, { useEffect, useRef, useState } from 'react';

const cache = new Map();   // listingKey → Promise of a photo address or null

export function firstPhoto(key) {
  if (!cache.has(key)) {
    cache.set(key, fetch(`/api/photos?listingKey=${encodeURIComponent(key)}`)
      .then(r => (r.ok ? r.json() : null))
      .then(d => d?.photos?.[0]?.thumb || d?.photos?.[0]?.url || null)
      .catch(() => null));
  }
  return cache.get(key);
}

export default function Photo({ listingKey, alt = '', style }) {
  const box = useRef(null);
  const [url, setUrl] = useState(null);

  useEffect(() => {
    let live = true;
    setUrl(null);
    const load = () => firstPhoto(listingKey).then(u => live && setUrl(u));
    if (!('IntersectionObserver' in window)) { load(); return () => { live = false; }; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); load(); } }, { rootMargin: '150px' });
    io.observe(box.current);
    return () => { live = false; io.disconnect(); };
  }, [listingKey]);

  return (
    <div ref={box} style={{ background: '#1e2028', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', ...style }}>
      {url
        ? <img src={url} alt={alt} decoding="async" onError={() => setUrl(null)} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}/>
        : <i className="ti ti-building-estate" style={{ fontSize: 26, color: 'rgba(255,255,255,.14)' }} aria-hidden="true"/>}
    </div>
  );
}
