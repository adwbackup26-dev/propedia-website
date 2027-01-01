// src/components/FilterModal.jsx — bottom-sheet filter modal for Propedia

import React, { useState, useEffect, useRef } from 'react';
import { EMPTY_PLACE, resolvePlace, suggestPlaces } from '../utils/places.js';

export const PROP_TYPES = [
  { id: 'res-sale',  label: 'Buy',             sub: 'Residential Sale',   tx: 'For Sale',  pt: 'Residential' },
  { id: 'res-rent',  label: 'Rent',            sub: 'Residential Lease',  tx: 'For Lease', pt: 'Residential' },
  { id: 'com-sale',  label: 'Commercial Sale', sub: 'Commercial Sale',    tx: 'For Sale',  pt: 'Commercial'  },
  { id: 'com-rent',  label: 'Commercial Rent', sub: 'Commercial Lease',   tx: 'For Lease', pt: 'Commercial'  },
];

// Several can be chosen, and they are kept as text: '2,3,4+'. Empty means any.
const BEDS     = ['1', '2', '3', '4+'];
const BATHS    = ['1', '2', '3+'];
const PARKING  = ['0', '1', '2', '3+'];
const SIZES    = [['', 'Any'], ['700', '700+'], ['1000', '1,000+'], ['1500', '1,500+'], ['2000', '2,000+'], ['2500', '2,500+']];
export const STRUCTURES = ['Freehold', 'Detached', 'Semi-Detached', 'Townhouse', 'Condo']; // 'Basement / Lower Unit' hidden pending TRREB data

export const DEFAULT_MODAL = {
  propType:   'res-sale',
  minPrice:   '',
  maxPrice:   '',
  beds:       '',
  baths:      '',
  parking:    '',
  entire:     false,
  minSize:    '',
  structures: [],
  place:      EMPTY_PLACE,
};

// ── style tokens ──────────────────────────────────────────────────────────────
const chip = active => ({
  height: 44, padding: '0 16px', borderRadius:10,
  border: `1.5px solid ${active ? '#0F4C5C' : 'var(--line)'}`,
  background: active ? '#0F4C5C' : '#fff',
  color: active ? '#fff' : 'var(--ink)',
  fontSize:15, fontWeight: active ? 600 : 400,
  cursor: 'pointer', fontFamily: 'inherit', transition: 'all .12s',
  whiteSpace: 'nowrap',
});

const lbl = {
  fontSize:15, fontWeight: 600, 
  color: 'var(--ink)',
  marginBottom: 10, display: 'block',
};

const inp = {
  height: 44, background: '#fff',
  border: '1px solid var(--border-md)', borderRadius:10,
  padding: '0 12px', fontSize:16, color: 'var(--ink)',
  outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box',
  width: '100%',
};

// Any, or one or more of the choices.
function Choices({ label, options, value, onChange }) {
  const on = value ? value.split(',') : [];
  const toggle = o => onChange(options.filter(x => (x === o) !== on.includes(x)).join(','));
  return (
    <div role="group" aria-label={`${label}, choose one or more`} style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
      <button type="button" aria-pressed={!on.length} onClick={() => onChange('')} style={chip(!on.length)}>Any</button>
      {options.map(o => <button type="button" key={o} aria-pressed={on.includes(o)} onClick={() => toggle(o)} style={chip(on.includes(o))}>{o}</button>)}
    </div>
  );
}
const listText = v => v.split(',').join(', ');
const hint = { fontWeight:400, fontSize:13, color:'var(--text-2)', marginLeft:8 };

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
    local.entire && local.propType === 'res-rent',
    !!local.minSize && local.propType.startsWith('res-'),
    local.structures.length > 0,
    !!local.place.label,
  ].filter(Boolean).length;

  // Format applied filters for display
  const appliedLabels = [];
  if (local.place.label) appliedLabels.push({ key: 'place', label: local.place.label });
  if (local.minPrice || local.maxPrice) {
    const money = v => `$${Number(v).toLocaleString('en-CA')}`, { minPrice: low, maxPrice: high } = local;
    appliedLabels.push({ key: 'price', label: low && high ? `${money(low)} to ${money(high)}` : high ? `Up to ${money(high)}` : `From ${money(low)}` });
  }
  if (local.beds) appliedLabels.push({ key: 'beds', label: `${listText(local.beds)} bed${local.beds !== '1' ? 's' : ''}` });
  if (local.baths) appliedLabels.push({ key: 'baths', label: `${listText(local.baths)} bath${local.baths !== '1' ? 's' : ''}` });
  if (local.parking) appliedLabels.push({ key: 'parking', label: `${listText(local.parking)} parking` });
  if (local.entire && local.propType === 'res-rent') appliedLabels.push({ key: 'entire', label: 'Entire home' });
  if (local.minSize && local.propType.startsWith('res-')) appliedLabels.push({ key: 'size', label: `${Number(local.minSize).toLocaleString('en-CA')}+ sq ft` });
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
          <span style={{ fontFamily:'var(--serif)', fontSize:26, fontWeight:700, color:'var(--ink)' }}>Filters</span>
          <button
            onClick={onClose}
            aria-label="Close filters"
            style={{
              width:44, height:44, borderRadius:'50%',
              border:'1px solid var(--line)', background:'var(--cream)',
              color:'var(--text-2)', fontSize:22, lineHeight:1,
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
                  color:'var(--text-2)', fontSize:16, cursor:'pointer', padding:0,
                }}
              >
                ×
              </button>
            )}
            {searchOpen && filteredSuggestions.length > 0 && (
              <div style={{
                position:'absolute', top:'100%', left:0, right:0, marginTop:4,
                background:'#fff', border:'1px solid rgba(15,76,92,.2)',
                borderRadius:10, maxHeight:200, overflowY:'auto', zIndex:10,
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
                    {s.display && <div style={{ fontSize:13, color:'var(--text-2)' }}>{s.city ? `${s.display} · ${s.city}` : s.display}</div>}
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
                  borderRadius:20, padding:'6px 10px 6px 12px', fontSize:13,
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
                      else if (f.key === 'entire') newLocal = { ...local, entire:false };
                      else if (f.key === 'size') newLocal = { ...local, minSize:'' };
                      else if (f.key === 'struct') newLocal = { ...local, structures:[] };
                      setLocal(newLocal);
                      onApply(newLocal);
                    }}
                    style={{
                      width:16, height:16, border:'none', background:'transparent',
                      color:'#0F4C5C', fontSize:15, cursor:'pointer', padding:0,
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

          {local.propType === 'res-rent' && (
            <section style={{ marginBottom:28 }}>
              <label style={{ display:'flex', alignItems:'flex-start', gap:12, minHeight:44, cursor:'pointer' }}>
                <input type="checkbox" checked={!!local.entire} onChange={e => set({ entire: e.target.checked })}
                  style={{ width:20, height:20, margin:'2px 0 0', flexShrink:0, accentColor:'#0F4C5C' }}/>
                <span>
                  <span style={{ display:'block', fontSize:16, fontWeight:600, color:'var(--ink)' }}>Entire home only</span>
                  <span style={{ display:'block', fontSize:13, color:'var(--text-2)', marginTop:2, lineHeight:1.5 }}>The whole property is for lease, as entered by the listing brokerage. No separate basement, floor or room rentals.</span>
                </span>
              </label>
            </section>
          )}

          {/* ── Bedrooms ──────────────────────────────────────────────── */}
          <section style={{ marginBottom:28 }}>
            <span style={lbl}>Bedrooms<span style={hint}>Choose one or more</span></span>
            <Choices label="Bedrooms" options={BEDS} value={local.beds} onChange={v => set({ beds: v })}/>
          </section>

          {/* ── Bathrooms ─────────────────────────────────────────────── */}
          <section style={{ marginBottom:28 }}>
            <span style={lbl}>Bathrooms<span style={hint}>Choose one or more</span></span>
            <Choices label="Bathrooms" options={BATHS} value={local.baths} onChange={v => set({ baths: v })}/>
          </section>

          {local.propType.startsWith('res-') && (
            <section style={{ marginBottom:28 }}>
              <span style={lbl}>Minimum size<span style={hint}>Square feet</span></span>
              <div role="group" aria-label="Minimum size in square feet" style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
                {SIZES.map(([v, l]) => <button type="button" key={v} aria-pressed={local.minSize === v} onClick={() => set({ minSize: v })} style={chip(local.minSize === v)}>{l}</button>)}
              </div>
            </section>
          )}

          {/* ── Parking ───────────────────────────────────────────────── */}
          <section style={{ marginBottom:28 }}>
            <span style={lbl}>Parking spaces<span style={hint}>Choose one or more</span></span>
            <Choices label="Parking spaces" options={PARKING} value={local.parking} onChange={v => set({ parking: v })}/>
            <p style={{ margin:'8px 0 0', fontSize:13, color:'var(--text-2)' }}>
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
                        width:20, height:20, borderRadius:6, flexShrink:0,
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
              color:'var(--text-2)', fontSize:15, fontWeight:500,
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
              color:'var(--ink)', fontSize:15, fontWeight:700,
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
