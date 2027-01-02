// One map for the whole site. It shows the same homes as the list, because both read
// the search from the web address. Visitors can draw a circle or an area to narrow it.

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import pip from 'point-in-polygon';
import FilterModal from '../components/FilterModal.jsx';
import PlaceSearch from '../components/PlaceSearch.jsx';
import Photo, { firstPhoto } from '../components/Photo.jsx';
import ListingNotice from '../components/ListingNotice.jsx';
import { bedsText, formatAddress, formatPrice, propertyTypeLabel } from '../utils/format.js';
import { SITE } from '../../lib/seo.js';
import { locate } from '../utils/geocode.js';
import TourBar from '../components/TourBar.jsx';
import SelectButton from '../components/SelectButton.jsx';
import { useClearOnNewSearch, useCompare } from '../hooks/useListings.js';
import { modalToURL, placeText, sortFromURL, urlToApiFilters, urlToModal } from '../utils/urlFilters.js';
import '../styles/map.css';
import Wordmark from '../components/Wordmark.jsx';

const GTA = { center: [43.7, -79.5], zoom: 10 };
const MAX_HOMES = 200;
const SHAPE = { color: '#0F4C5C', weight: 3, fillColor: '#0F4C5C', fillOpacity: 0.12 };

const specs = l => [l.BedroomsTotal != null && `${bedsText(l)} bed`, l.BathroomsTotalInteger != null && `${l.BathroomsTotalInteger} bath`, propertyTypeLabel(l.PropertySubType)].filter(Boolean).join(' · ');
const price = l => `${formatPrice(l.ListPrice)}${l.TransactionType === 'For Lease' ? '/mo' : ''}`;

// Popup built from elements, not HTML text, so listing data can never run as code
function popupFor(homes, open) {
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  const box = el('div', 'mp-pop');
  if (homes.length > 1) box.append(el('p', 'mp-pop-n', `${homes.length} homes at this spot`));
  homes.forEach(({ l, exact }) => {
    const b = el('button', 'mp-pop-home');
    b.type = 'button';
    if (homes.length === 1) {
      const img = el('img'); img.alt = ''; img.hidden = true; b.append(img);
      firstPhoto(l.ListingKey).then(u => { if (u) { img.src = u; img.hidden = false; } });
    }
    b.append(el('strong', '', price(l)), el('span', '', formatAddress(l)), el('span', 'dim', specs(l)));
    if (l.ListOfficeName) b.append(el('span', 'dim', `Listed by ${l.ListOfficeName}`));
    if (!exact) b.append(el('span', 'dim', 'Approximate location, from the postal code'));
    b.append(el('span', 'go', 'View home →'));
    b.addEventListener('click', () => open(l.ListingKey));
    box.append(b);
  });
  return box;
}

export default function MapPage() {
  const navigate = useNavigate();
  const box      = useRef(null);
  const map      = useRef(null);
  const pins     = useRef([]);        // [{ marker, homes }]
  const shapeRef = useRef(null);
  const [token, setToken]   = useState(null);     // null = asking, '' = unavailable
  const [ready, setReady]   = useState(false);
  const [modal, setModal]   = useState(urlToModal);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [homes, setHomes]   = useState([]);       // [{ l, lat, lng, exact }]
  const [status, setStatus] = useState({ state: 'loading', total: 0, loaded: 0 });
  const [tool, setTool]     = useState(null);     // 'circle' | 'area' | null
  const [area, setArea]     = useState(null);     // { has(lat, lng) } | null

  const { saved, full, toggleSave, isSaved, addAll, clearAll } = useCompare();
  const last = useClearOnNewSearch(modal, { saved, addAll, clearAll });
  const lease = modal.propType.endsWith('rent');

  useEffect(() => {
    document.title = 'Map search | Propedia';
    fetch('/api/maptoken').then(r => (r.ok ? r.json() : {})).then(d => setToken(d.token || '')).catch(() => setToken(''));
    return () => { document.title = SITE.title; };
  }, []);

  // ── The map itself (once) ────────────────────────────────────────────────
  useEffect(() => {
    if (!token || map.current) return undefined;
    const m = L.map(box.current, { ...GTA, zoomControl: false, attributionControl: true });
    map.current = m;
    m.attributionControl.setPrefix(false);
    L.control.zoom({ position: 'topright' }).addTo(m);
    L.tileLayer(`https://api.mapbox.com/styles/v1/mapbox/light-v11/tiles/512/{z}/{x}/{y}@2x?access_token=${token}`, {
      tileSize: 512, zoomOffset: -1, minZoom: 5, maxZoom: 19,
      attribution: '© <a href="https://www.mapbox.com/about/maps/">Mapbox</a> © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> <a href="https://www.mapbox.com/map-feedback/">Improve this map</a>',
    }).addTo(m);
    const near = () => box.current?.classList.toggle('near', m.getZoom() >= 14);
    m.on('zoomend', near); near();
    setReady(true);
    const ro = new ResizeObserver(() => m.invalidateSize()); ro.observe(box.current);
    return () => { ro.disconnect(); m.remove(); map.current = null; };
  }, [token]);

  // ── Load the homes for the current search ────────────────────────────────
  const clearShape = useCallback(() => { shapeRef.current?.remove(); shapeRef.current = null; setArea(null); setTool(null); }, []);

  useEffect(() => {
    if (!ready) return undefined;
    let live = true;
    setHomes([]); setStatus({ state: 'loading', total: 0, loaded: 0 }); clearShape(); map.current.closePopup();
    (async () => {
      const f = Object.fromEntries(Object.entries(urlToApiFilters()).filter(([, v]) => v !== ''));
      const page = async p => {
        const r = await fetch(`/api/listings?${new URLSearchParams({ ...f, page: p, limit: 50 })}`);
        if (!r.ok) throw new Error('listings');
        return r.json();
      };
      const first = await page(1);
      const rest  = await Promise.all(Array.from({ length: Math.min(first.pages, MAX_HOMES / 50) - 1 }, (_, i) => page(i + 2).catch(() => ({ listings: [] }))));
      const all   = [...new Map([first, ...rest].flatMap(d => d.listings).map(l => [l.ListingKey, l])).values()];
      if (!live) return;
      setStatus({ state: 'placing', total: first.total, looked: first.note, loaded: all.length });

      const placed = [];
      for (let i = 0; i < all.length; i += 20) {
        const spots = await Promise.all(all.slice(i, i + 20).map(async l => ({ l, at: await locate(l, token) })));
        if (!live) return;
        spots.forEach(({ l, at }) => at && placed.push({ l, ...at }));
        setHomes([...placed]);
        // Move to the results once there is something to see. With no place chosen, stay on the GTA.
        if ((i === 0 || i + 20 >= all.length) && modal.place.label && placed.length) {
          map.current.fitBounds(L.latLngBounds(placed.map(h => [h.lat, h.lng])).pad(0.08), { maxZoom: 15 });
        }
      }
      setStatus({ state: 'done', total: first.total, looked: first.note, loaded: all.length, missing: all.length - placed.length });
    })().catch(() => live && setStatus({ state: 'error', total: 0, loaded: 0 }));
    return () => { live = false; };
  }, [ready, modal]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Pins, one per spot: homes in the same building share a pin ───────────
  useEffect(() => {
    if (!map.current) return;
    pins.current.forEach(p => p.marker.remove());
    const spots = new Map();
    homes.forEach(h => { const k = `${h.lat.toFixed(5)},${h.lng.toFixed(5)}`; spots.set(k, [...(spots.get(k) || []), h]); });
    pins.current = [...spots.values()].map(group => {
      const label = group.length > 1 ? `${group.length} homes` : formatPrice(group[0].l.ListPrice);
      const marker = L.marker([group[0].lat, group[0].lng], {
        title: group.length > 1 ? label : `${price(group[0].l)}, ${formatAddress(group[0].l)}`,
        icon: L.divIcon({ className: 'mp-pin', iconSize: [0, 0], html: `<i${group.length > 1 ? ' class="many"' : ''}>${group.length > 1 ? group.length : ''}</i><b>${label}</b>` }),
      }).addTo(map.current);
      marker.bindPopup(() => popupFor(group, k => navigate(`/listing/${k}`)), { minWidth: 230, maxWidth: 230, maxHeight: Math.min(340, box.current.clientHeight - 130), className: 'mp-popup', autoPanPaddingTopLeft: [12, 68], autoPanPaddingBottomRight: [60, 12] });
      return { marker, homes: group };
    });
  }, [homes, navigate]);

  // ── Drawn area ───────────────────────────────────────────────────────────
  const shown = useMemo(() => (area ? homes.filter(h => area.has(h.lat, h.lng)) : homes), [homes, area]);
  useEffect(() => {
    pins.current.forEach(p => p.marker.getElement()?.classList.toggle('off', !!area && !area.has(p.homes[0].lat, p.homes[0].lng)));
  }, [area, homes]);

  // Press, drag, let go. Works the same with a mouse or a finger.
  useEffect(() => {
    const m = map.current, el = box.current;
    if (!tool || !m) return undefined;
    const lock = ['dragging', 'touchZoom', 'doubleClickZoom', 'scrollWheelZoom', 'boxZoom'];
    lock.forEach(k => m[k]?.disable());
    el.classList.add('drawing');
    let start = null, pts = [], last = null, id = null;

    const down = e => {
      if (id !== null || e.button > 0 || e.target.closest('.leaflet-control')) return;
      e.preventDefault();
      id = e.pointerId; el.setPointerCapture?.(id);
      start = m.mouseEventToLatLng(e); pts = [start]; last = [e.clientX, e.clientY];
      shapeRef.current?.remove(); setArea(null);
      shapeRef.current = (tool === 'circle' ? L.circle(start, { ...SHAPE, radius: 1 }) : L.polygon([start], SHAPE)).addTo(m);
    };
    const move = e => {
      if (e.pointerId !== id) return;
      const at = m.mouseEventToLatLng(e);
      if (tool === 'circle') shapeRef.current.setRadius(Math.max(1, m.distance(start, at)));
      else if (Math.hypot(e.clientX - last[0], e.clientY - last[1]) > 5) { pts.push(at); last = [e.clientX, e.clientY]; shapeRef.current.setLatLngs(pts); }
    };
    const up = e => {
      if (e.pointerId !== id) return;
      id = null;
      const layer = shapeRef.current, b = layer.getBounds();
      const px = m.latLngToContainerPoint(b.getNorthEast()).distanceTo(m.latLngToContainerPoint(b.getSouthWest()));
      if (e.type === 'pointercancel' || px < 24) { layer.remove(); shapeRef.current = null; return; }   // a tap, not a shape
      if (tool === 'circle') { const c = layer.getLatLng(), r = layer.getRadius(); setArea({ has: (lat, lng) => m.distance(c, [lat, lng]) <= r }); }
      else { const ring = pts.map(p => [p.lng, p.lat]); setArea({ has: (lat, lng) => pip([lng, lat], ring) }); }
      setTimeout(() => setTool(null), 0);
    };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);     el.addEventListener('pointercancel', up);
    return () => {
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);     el.removeEventListener('pointercancel', up);
      lock.forEach(k => m[k]?.enable());
      setTimeout(() => el.classList.remove('drawing'), 60);   // so letting go does not also click a pin
    };
  }, [tool]);

  // ── Search and filters ───────────────────────────────────────────────────
  const apply = next => {
    const qs = modalToURL(next, sortFromURL());
    window.history.replaceState(window.history.state, '', qs ? `/map?${qs}` : '/map');
    setModal(next);
  };

  const showOnMap = h => {
    const pin = pins.current.find(p => p.homes.includes(h));
    if (pin) { map.current.setView([h.lat, h.lng], Math.max(map.current.getZoom(), 15), { animate: false }); pin.marker.openPopup(); }
  };

  const done  = status.state === 'done';
  const count = status.state === 'loading' ? 'Finding homes…'
    : status.state === 'error' ? 'Homes could not be loaded. Please try again.'
    : area ? `${shown.length} home${shown.length === 1 ? '' : 's'} in your area`
    : `${status.total.toLocaleString('en-CA')} ${lease ? 'rentals' : 'homes'} ${placeText(modal.place, status.looked)}`;
  const note = status.state === 'placing' ? `Placing homes on the map: ${homes.length} of ${status.loaded}`
    : done && status.total > status.loaded ? `Showing ${status.loaded} of ${status.total.toLocaleString('en-CA')}. Pick a neighbourhood or add filters to see the rest.`
    : done && status.missing ? `${status.missing} could not be placed on the map.` : '';

  return (
    <div className="mp-page">
      <header className="mp-bar">
        <Wordmark/>
        <Link to={`/${window.location.search}`} className="mp-btn"><span aria-hidden="true">←</span>Back</Link>
        <PlaceSearch value={modal.place.label} onPick={place => apply({ ...modal, place })}/>
        <button className="mp-btn" onClick={() => setFiltersOpen(true)} aria-haspopup="dialog"><i className="ti ti-adjustments-horizontal" aria-hidden="true"/>Filters</button>
      </header>

      <div className="mp-body">
        <section className="mp-side" aria-label="Homes on the map">
          <div className="mp-count" aria-live="polite"><strong>{count}</strong>{note && <span>{note}</span>}</div>
          <ul className="mp-cards">
            {shown.map(h => (
              <li key={h.l.ListingKey} className={`mp-card${isSaved(h.l.ListingKey) ? ' is-picked' : ''}`}>
                <Link to={`/listing/${h.l.ListingKey}`}>
                  <Photo listingKey={h.l.ListingKey} style={{ width: '100%', height: 116 }}/>
                  <div className="mp-info">
                    <strong>{price(h.l)}</strong><span>{formatAddress(h.l)}</span><span className="dim">{specs(h.l)}</span><span className="dim">{h.l.ListOfficeName}</span>
                  </div>
                </Link>
                <SelectButton on={isSaved(h.l.ListingKey)} onToggle={() => toggleSave(h.l)} address={formatAddress(h.l)}/>
                <button className="mp-find" onClick={() => showOnMap(h)} aria-label={`Show ${formatAddress(h.l)} on the map`}><i className="ti ti-map-pin" aria-hidden="true"/></button>
              </li>
            ))}
          </ul>
          {done && !shown.length && <p className="mp-none">{area ? 'No homes in this area. Try drawing a bigger one.' : 'No homes match this search. Try fewer filters or a wider area.'}</p>}
          <p className="mp-legal">Listing data provided by TRREB through PropTx. <ListingNotice/> Propedia is operated by Anirudha Warhadpande, REALTOR®, HomeLife Miracle Realty Ltd., Brokerage. <a href="/terms">Terms</a></p>
        </section>

        <div className="mp-map">
          <div ref={box} className="mp-canvas"/>
          <a className="mp-logo" href="https://www.mapbox.com/" target="_blank" rel="noopener noreferrer" aria-label="Mapbox"/>
          {token === '' && <p className="mp-hint">The map is not available right now. <Link to={`/${window.location.search}`}>See these homes as a list</Link></p>}
          {ready && (
            <div className="mp-tools" role="group" aria-label="Draw on the map">
              {area
                ? <button onClick={clearShape}><i className="ti ti-x" aria-hidden="true"/>Clear drawing</button>
                : <>
                    <button disabled={!done || !homes.length} aria-pressed={tool === 'area'} onClick={() => setTool(t => (t === 'area' ? null : 'area'))}><i className="ti ti-pencil" aria-hidden="true"/>Draw area</button>
                    <button disabled={!done || !homes.length} aria-pressed={tool === 'circle'} onClick={() => setTool(t => (t === 'circle' ? null : 'circle'))}><svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="8" cy="8" r="6"/></svg>Circle</button>
                  </>}
            </div>
          )}
          {tool && <p className="mp-hint">{tool === 'circle' ? 'Press on the centre and drag outward' : 'Press and drag around the area you want'}</p>}
        </div>
      </div>

      <TourBar saved={saved} full={full} onRemove={toggleSave} onClear={clearAll} last={last}/>
      <FilterModal isOpen={filtersOpen} onClose={() => setFiltersOpen(false)} onApply={apply} initialValues={modal}/>
    </div>
  );
}
