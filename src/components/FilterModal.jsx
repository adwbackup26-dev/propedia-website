// src/components/FilterModal.jsx — bottom-sheet filter modal for Propedia

import React, { useState, useEffect, useRef } from 'react';
import { EMPTY_PLACE, resolvePlace, suggestPlaces } from '../utils/places.js';

export const PROP_TYPES = [
  { id: 'res-sale',  label: 'Buy',             sub: 'Residential Sale',   tx: 'For Sale',  pt: 'Residential' },
  { id: 'res-rent',  label: 'Rent',            sub: 'Residential Lease',  tx: 'For Lease', pt: 'Residential' },
  { id: 'com-sale',  label: 'Commercial Sale', sub: 'Commercial Sale',    tx: 'For Sale',  pt: 'Commercial'  },
  { id: 'com-rent',  label: 'Commercial Rent', sub: 'Commercial Lease',   tx: 'For Lease', pt: 'Commercial'  },
];

const BEDS     = [{ v:'', l:'Any' }, { v:'1', l:'1' }, { v:'2', l:'2' }, { v:'3', l:'3' }, { v:'4', l:'4+' }];
const BATHS    = [{ v:'', l:'Any' }, { v:'1', l:'1' }, { v:'2', l:'2' }, { v:'3', l:'3+' }];
const PARKING  = [{ v:'', l:'Any' }, { v:'0', l:'0' }, { v:'1', l:'1' }, { v:'2', l:'2' }, { v:'3', l:'3+' }];
export const STRUCTURES = ['Freehold', 'Detached', 'Semi-Detached', 'Townhouse', 'Condo']; // 'Basement / Lower Unit' hidden pending TRREB data

export const DEFAULT_MODAL = {
  propType:   'res-sale',
  minPrice:   '',
  maxPrice:   '',
  beds:       '',
  baths:      '',
  parking:    '',
  structures: [],
  place:      EMPTY_PLACE,
};

// ── style tokens ──────────────────────────────────────────────────────────────
const chip = active => ({
  height: 38, padding: '0 16px', borderRadius: 8,
  border: `1.5px solid ${active ? '#0F4C5C' : 'var(--line)'}`,
  background: active ? '#0F4C5C' : '#fff',
  color: active ? '#fff' : 'var(--ink)',
  fontSize: 15, fontWeight: active ? 600 : 400,
  cursor: 'pointer', fontFamily: 'inherit', transition: 'all .12s',
  whiteSpace: 'nowrap',
});

const lbl = {
  fontSize: 15, fontWeight: 600, 
  color: 'var(--ink)',
  marginBottom: 10, display: 'block',
};

const inp = {
  height: 44, background: '#fff',
  border: '1px solid var(--border-md)', borderRadius: 8,
  padding: '0 12px', fontSize: 16, color: 'var(--ink)',
  outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box',
  width: '100%',
};

// ── component ─────────────────────────────────────────────────────────────────
export default function FilterModal({ isOpen, onClose, onApply, initialValues }) {
  const [local, setLocal] = useState(DEFAULT_MODAL);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const searchRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setLocal(initialValues ?? DEFAULT_MODAL);
      setSearchInput(initialValues?.place?.label || '');
      setSearchOpen(false);
    }
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const handleClickOutside = e => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
    };
    if (searchOpen) document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [searchOpen]);

  if (!isOpen) return null;

  const set = patch => setLocal(p => ({ ...p, ...patch }));

  const filteredSuggestions = suggestPlaces(searchInput);

  const handleSelectPlace = p => {
    const newLocal = { ...local, place: p };
    setLocal(newLocal);
    setSearchInput(p.label);
    setSearchOpen(false);
    onApply(newLocal);
  };

  const handleRemovePlace = () => handleSelectPlace(EMPTY_PLACE);

  const isRent      = local.propType === 'res-rent' || local.propType === 'com-rent';
  const showStructure = true;

  const toggleStructure = s =>
    set({ structures: local.structures.includes(s)
      ? local.structures.filter(x => x !== s)
      : [...local.structures, s] });

  const handleApply = () => {
    // Text typed without picking a suggestion still counts
    const typed = searchInput.trim();
    onApply(typed === local.place.label ? local : { ...local, place: resolvePlace(typed) });
    onClose();
  };
  const handleClear = () => { setLocal(DEFAULT_MODAL); setSearchInput(''); };

  // active filter count for footer hint
  const activeCount = [
    local.propType !== 'res-sale',
    !!local.minPrice,
    !!local.maxPrice,
    !!local.beds,
    !!local.baths,
    !!local.parking,
    local.structures.length > 0,
    !!local.place.label,
  ].filter(Boolean).length;

  // Format applied filters for display
  const appliedLabels = [];
  if (local.place.label) appliedLabels.push({ key: 'place', label: local.place.label });
  if (local.minPrice || local.maxPrice) {
    const priceLabel = [local.minPrice || '—', local.maxPrice || '—'].join('–');
    appliedLabels.push({ key: 'price', label: `$${priceLabel}` });
  }
  if (local.beds) appliedLabels.push({ key: 'beds', label: `${local.beds} bed${local.beds !== '1' ? 's' : ''}` });
  if (local.baths) appliedLabels.push({ key: 'baths', label: `${local.baths} bath${local.baths !== '1' ? 's' : ''}` });
  if (local.parking) appliedLabels.push({ key: 'parking', label: `${local.parking} parking` });
  if (local.structures.length > 0) appliedLabels.push({ key: 'struct', label: local.structures.join(', ') });

  return (
    <>
      {/* ── Overlay ──────────────────────────────────────────────────────── */}
      <div
        onClick={onClose}
        style={{ position:'fixed', inset:0, background:'rgba(20,33,61,.55)', zIndex:1000 }}
      />

      {/* ── Sheet ────────────────────────────────────────────────────────── */}
      <div style={{
        position:'fixed', bottom:0, left:0, right:0, zIndex:1001, maxWidth:760, margin:'0 auto',
        background:'#fff', borderRadius:'16px 16px 0 0',
        border:'1px solid rgba(15,76,92,.2)', borderBottom:'none',
        maxHeight:'90vh', display:'flex', flexDirection:'column',
        fontFamily:'var(--sans)',
      }}>

        {/* Header */}
        <div style={{
          display:'flex', alignItems:'center', justifyContent:'space-between',
          padding:'18px 20px 14px', borderBottom:'1px solid var(--line)',
          flexShrink:0,
        }}>
          <span style={{ fontFamily:'var(--serif)', fontSize:24, fontWeight:700, color:'var(--ink)' }}>Filters</span>
          <button
            onClick={onClose}
            aria-label="Close filters"
            style={{
              width:32, height:32, borderRadius:'50%',
              border:'1px solid var(--line)', background:'var(--cream)',
              color:'var(--text-2)', fontSize:20, lineHeight:1,
              cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center',
              fontFamily:'inherit',
            }}
          >×</button>
        </div>

        {/* Search section */}
        <div style={{ padding:'16px 20px 0', flexShrink:0, borderBottom:'1px solid var(--line)' }}>
          <span style={lbl}>Search</span>
          <div style={{ position:'relative', marginBottom:12 }}>
            <input
              ref={searchRef}
              type="text"
              placeholder="City, neighbourhood, street or postal code"
              value={searchInput}
              onChange={e => { setSearchInput(e.target.value); setSearchOpen(true); }}
              onFocus={() => setSearchOpen(true)}
              style={{ ...inp, paddingRight:40 }}
            />
            {searchInput && (
              <button
                onClick={() => { setSearchInput(''); set({ place: EMPTY_PLACE }); }}
                style={{
                  position:'absolute', right:12, top:'50%', transform:'translateY(-50%)',
                  width:24, height:24, border:'none', background:'transparent',
                  color:'var(--text-2)', fontSize:18, cursor:'pointer', padding:0,
                }}
              >
                ×
              </button>
            )}
            {searchOpen && filteredSuggestions.length > 0 && (
              <div style={{
                position:'absolute', top:'100%', left:0, right:0, marginTop:4,
                background:'#fff', border:'1px solid rgba(15,76,92,.2)',
                borderRadius:8, maxHeight:200, overflowY:'auto', zIndex:10,
              }}>
                {filteredSuggestions.map(s => (
                  <button
                    key={`${s.type}-${s.key}`}
                    onClick={() => handleSelectPlace(s)}
                    style={{
                      width:'100%', textAlign:'left', padding:'12px', border:'none',
                      background:'transparent', color:'var(--ink)',
                      fontSize:13, cursor:'pointer', borderBottom:'1px solid var(--line)',
                    }}
                  >
                    {s.label}
                    {s.display && <div style={{ fontSize:12, color:'var(--text-2)' }}>{s.city ? `${s.display} · ${s.city}` : s.display}</div>}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Applied filters display */}
        {appliedLabels.length > 0 && (
          <div style={{ padding:'12px 20px', background:'rgba(15,76,92,.04)', borderBottom:'1px solid rgba(15,76,92,.1)', flexShrink:0 }}>
            <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
              {appliedLabels.map(f => (
                <div key={f.key} style={{
                  display:'flex', alignItems:'center', gap:6,
                  background:'rgba(15,76,92,.15)', border:'1px solid rgba(15,76,92,.25)',
                  borderRadius:20, padding:'6px 10px 6px 12px', fontSize:12,
                  color:'#0F4C5C',
                }}>
                  {f.label}
                  <button
                    onClick={() => {
                      let newLocal = { ...local };
                      if (f.key === 'place') {
                        handleRemovePlace();
                        return;
                      } else if (f.key === 'price') newLocal = { ...local, minPrice:'', maxPrice:'' };
                      else if (f.key === 'beds') newLocal = { ...local, beds:'' };
                      else if (f.key === 'baths') newLocal = { ...local, baths:'' };
                      else if (f.key === 'parking') newLocal = { ...local, parking:'' };
                      else if (f.key === 'struct') newLocal = { ...local, structures:[] };
                      setLocal(newLocal);
                      onApply(newLocal);
                    }}
                    style={{
                      width:16, height:16, border:'none', background:'transparent',
                      color:'#0F4C5C', fontSize:14, cursor:'pointer', padding:0,
                      display:'flex', alignItems:'center', justifyContent:'center',
                    }}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Scrollable body */}
        <div style={{ overflowY:'auto', padding:'20px 20px 8px', flex:1, WebkitOverflowScrolling:'touch' }}>

          {/* ── Property Type ─────────────────────────────────────────── */}
          <section style={{ marginBottom:28 }}>
            <span style={lbl}>Property type</span>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
              {PROP_TYPES.map(pt => (
                <button
                  key={pt.id}
                  onClick={() => set({ propType: pt.id, structures: [] })}
                  style={chip(local.propType === pt.id)}
                >
                  {pt.label}
                </button>
              ))}
            </div>
          </section>

          {/* ── Price Range ───────────────────────────────────────────── */}
          <section style={{ marginBottom:28 }}>
            <span style={lbl}>Price range</span>
            <div style={{ display:'flex', gap:10 }}>
              <div style={{ flex:1, position:'relative' }}>
                <span style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', color:'var(--text-2)', fontSize:13, pointerEvents:'none' }}>$</span>
                <input
                  type="number" placeholder="Min" value={local.minPrice}
                  onChange={e => set({ minPrice: e.target.value })}
                  style={{ ...inp, paddingLeft:26 }}
                />
              </div>
              <div style={{ flex:1, position:'relative' }}>
                <span style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', color:'var(--text-2)', fontSize:13, pointerEvents:'none' }}>$</span>
                <input
                  type="number" placeholder="Max" value={local.maxPrice}
                  onChange={e => set({ maxPrice: e.target.value })}
                  style={{ ...inp, paddingLeft:26 }}
                />
              </div>
            </div>
          </section>

          {/* ── Bedrooms ──────────────────────────────────────────────── */}
          <section style={{ marginBottom:28 }}>
            <span style={lbl}>Bedrooms</span>
            <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
              {BEDS.map(b => (
                <button key={b.v} onClick={() => set({ beds: b.v })} style={chip(local.beds === b.v)}>{b.l}</button>
              ))}
            </div>
          </section>

          {/* ── Bathrooms ─────────────────────────────────────────────── */}
          <section style={{ marginBottom:28 }}>
            <span style={lbl}>Bathrooms</span>
            <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
              {BATHS.map(b => (
                <button key={b.v} onClick={() => set({ baths: b.v })} style={chip(local.baths === b.v)}>{b.l}</button>
              ))}
            </div>
          </section>

          {/* ── Parking ───────────────────────────────────────────────── */}
          <section style={{ marginBottom:28 }}>
            <span style={lbl}>Parking spaces</span>
            <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
              {PARKING.map(p => (
                <button key={p.v} onClick={() => set({ parking: p.v })} style={chip(local.parking === p.v)}>{p.l}</button>
              ))}
            </div>
            <p style={{ margin:'8px 0 0', fontSize:12, color:'var(--text-2)' }}>
              Not all listings include parking data
            </p>
          </section>

          {/* ── Property Structure (sales only) ───────────────────────── */}
          {showStructure && (
            <section style={{ marginBottom:28 }}>
              <span style={lbl}>Home type</span>
              <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                {STRUCTURES.map(s => {
                  const checked = local.structures.includes(s);
                  return (
                    <label
                      key={s}
                      onClick={() => toggleStructure(s)}
                      style={{ display:'flex', alignItems:'center', gap:12, cursor:'pointer', userSelect:'none' }}
                    >
                      <div style={{
                        width:20, height:20, borderRadius:5, flexShrink:0,
                        border:`2px solid ${checked ? '#0F4C5C' : 'var(--line)'}`,
                        background: checked ? '#0F4C5C' : 'transparent',
                        display:'flex', alignItems:'center', justifyContent:'center',
                        transition:'all .12s',
                      }}>
                        {checked && (
                          <svg width="11" height="9" viewBox="0 0 11 9" fill="none">
                            <path d="M1 4.5l3.5 3L10 1" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        )}
                      </div>
                      <span style={{ fontSize:16, color:'var(--ink)' }}>{s}</span>
                    </label>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Footer */}
        <div style={{
          display:'flex', gap:10, padding:'14px 20px',
          borderTop:'1px solid var(--line)', flexShrink:0,
          paddingBottom:'max(14px, env(safe-area-inset-bottom))',
        }}>
          <button
            onClick={handleClear}
            style={{
              flex:1, height:48, borderRadius:10,
              border:'1px solid var(--line)', background:'transparent',
              color:'var(--text-2)', fontSize:14, fontWeight:500,
              cursor:'pointer', fontFamily:'inherit',
            }}
          >
            Clear all
          </button>
          <button
            onClick={handleApply}
            style={{
              flex:2, height:48, borderRadius:10,
              border:'none', background:'var(--gold)',
              color:'var(--ink)', fontSize:14, fontWeight:700,
              cursor:'pointer', fontFamily:'inherit',
            }}
          >
            {activeCount > 0 ? `Apply (${activeCount})` : 'Apply filters'}
          </button>
        </div>
      </div>
    </>
  );
}
