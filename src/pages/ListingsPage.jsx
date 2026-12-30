// src/pages/ListingsPage.jsx — Propedia marketplace homepage
// Dark theme · slim nav · filter modal · 2-column grid · photo carousel cards

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import FilterModal, { PROP_TYPES, DEFAULT_MODAL } from '../components/FilterModal.jsx';
import ListingCard, { ListingCardSkeleton } from '../components/ListingCard.jsx';
import CompareBar from '../components/CompareBar.jsx';
import VOWSignupWall from '../components/VOWSignupWall.jsx';
import propediaLogo from '/ITERATION-LOGO.png';
import { useListings, useCompare, getVOWSession, DEFAULT_FILTERS as DEFAULT_FILTERS_SHAPE } from '../hooks/useListings.js';
import { EMPTY_PLACE, resolvePlace, suggestPlaces, placeFromURL } from '../utils/places.js';
import '../styles/listings.css';

// ── Icons ────────────────────────────────────────────────────────────────────
const SearchIcon = () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="7" cy="7" r="5"/><path d="M11 11l3 3"/></svg>;
const GridIcon   = () => <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor"><rect x="0" y="0" width="7" height="7" rx="1.5"/><rect x="9" y="0" width="7" height="7" rx="1.5"/><rect x="0" y="9" width="7" height="7" rx="1.5"/><rect x="9" y="9" width="7" height="7" rx="1.5"/></svg>;
const ListIcon   = () => <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor"><rect x="0" y="1" width="16" height="2.5" rx="1.25"/><rect x="0" y="6.75" width="16" height="2.5" rx="1.25"/><rect x="0" y="12.5" width="16" height="2.5" rx="1.25"/></svg>;

// ── type → icon mapping ───────────────────────────────────────────────────────
const TYPE_ICON = {
  region:       'ti-map-2',
  city:         'ti-building-community',
  hood:         'ti-map-pin',
  road:         'ti-road',
  intersection: 'ti-arrows-cross',
  landmark:     'ti-star',
  postal:       'ti-mail',
  listing:      'ti-home',
};

// ── Address search hook — debounced API call for specific addresses ────────────
function useAddressSearch(query) {
  const [results, setResults] = React.useState([]);
  const timerRef = React.useRef(null);

  React.useEffect(() => {
    // Only run address search when query looks like a specific address
    // (contains digit, or long enough that no static suggestions match well)
    const q = query.trim();
    if (q.length < 3) { setResults([]); return; }

    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        if (!res.ok) return;
        const data = await res.json();
        setResults((data.results || []).map(r => ({
          type:       'listing',
          listingKey: r.listingKey,
          status:     r.status,
          label:      [r.address, r.city, r.province, r.postalCode].filter(Boolean).join(', '),
          display:    r.status,
          city:       r.city,
          searchTerm: r.address,
          transactionType: r.transactionType,
        })));
      } catch { /* silent */ }
    }, 380);

    return () => clearTimeout(timerRef.current);
  }, [query]);

  return results;
}

// ── Pagination ────────────────────────────────────────────────────────────────
function Pagination({ page, pages, onPageChange }) {
  if (pages <= 1) return null;
  const nums = [];
  if (pages <= 7) { for (let i = 1; i <= pages; i++) nums.push(i); }
  else {
    nums.push(1);
    if (page > 3) nums.push('…');
    for (let i = Math.max(2, page-1); i <= Math.min(pages-1, page+1); i++) nums.push(i);
    if (page < pages-2) nums.push('…');
    nums.push(pages);
  }
  return (
    <nav className="pagination" aria-label="Listings pagination">
      <button className="pagination__btn" onClick={() => onPageChange(page-1)} disabled={page===1} aria-label="Previous">‹</button>
      {nums.map((p,i) => p === '…'
        ? <span key={`e${i}`} className="pagination__ellipsis">…</span>
        : <button key={p} className={`pagination__btn${p===page?' active':''}`} onClick={() => onPageChange(p)} aria-current={p===page?'page':undefined}>{p}</button>)}
      <button className="pagination__btn" onClick={() => onPageChange(page+1)} disabled={page===pages} aria-label="Next">›</button>
    </nav>
  );
}

// ── URL ↔ modal state helpers ─────────────────────────────────────────────────
function modalToURL(m, sort) {
  const sp = new URLSearchParams();
  if (m.propType   !== 'res-sale') sp.set('pt',       m.propType);
  if (m.minPrice)                  sp.set('minPrice',  m.minPrice);
  if (m.maxPrice)                  sp.set('maxPrice',  m.maxPrice);
  if (m.beds)                      sp.set('beds',      m.beds);
  if (m.baths)                     sp.set('baths',     m.baths);
  if (m.parking)                   sp.set('parking',   m.parking);
  if (m.structures.length)         sp.set('st',        m.structures.join(','));
  if (m.place?.key)                sp.set('place',     m.place.key);
  if (sort && sort !== 'relevance') sp.set('sort', sort);
  return sp.toString();
}

function urlToModal() {
  const sp = new URLSearchParams(window.location.search);
  const stRaw = sp.get('st') || '';
  return {
    propType:   sp.get('pt')       || 'res-sale',
    minPrice:   sp.get('minPrice') || '',
    maxPrice:   sp.get('maxPrice') || '',
    beds:       sp.get('beds')     || '',
    baths:      sp.get('baths')    || '',
    parking:    sp.get('parking')  || '',
    structures: stRaw ? stRaw.split(',').filter(Boolean) : [],
    place:      placeFromURL(sp),
  };
}

function urlToApiFilters() {
  const sp = new URLSearchParams(window.location.search);
  const m  = urlToModal();
  const pt = PROP_TYPES.find(p => p.id === m.propType) || PROP_TYPES[0];
  const sortId  = sortFromURL();
  const sortOpt = SORT_OPTIONS.find(o => o.id === sortId) || SORT_OPTIONS[0];
  return {
    ...DEFAULT_FILTERS_SHAPE,
    transactionType: pt.tx,
    propertyType:    pt.pt,
    minPrice:        m.minPrice,
    maxPrice:        m.maxPrice,
    minBeds:         m.beds,
    minBaths:        m.baths,
    minParking:      m.parking,
    structures:      m.structures.join(','),
    ...m.place.patch,
    sortBy:          sortOpt.sortBy,
    sortDir:         sortOpt.sortDir,
  };
}

// "in Port Credit, Mississauga", "near Yonge & Bloor", or "across Ontario" when no place is chosen
function placeText(p) {
  if (!p?.label) return 'across Ontario';
  return `${['road', 'intersection'].includes(p.type) ? 'near' : p.type === 'other' ? 'matching' : 'in'} ${p.type === 'hood' ? p.key : p.label}`;
}

// ── active filter count for Filters button badge ──────────────────────────────
function countActive(m) {
  return [
    m.propType !== 'res-sale',
    !!m.minPrice, !!m.maxPrice,
    !!m.beds, !!m.baths, !!m.parking,
    m.structures.length > 0,
  ].filter(Boolean).length;
}

// ── Sort options ──────────────────────────────────────────────────────────────
const SORT_OPTIONS = [
  { id: 'relevance',  label: 'Recently updated',   sortBy: 'ModificationTimestamp',  sortDir: 'desc' },
  { id: 'newest',     label: 'Newest listed',      sortBy: 'OriginalEntryTimestamp', sortDir: 'desc' },
  { id: 'oldest',     label: 'Longest on market',  sortBy: 'OriginalEntryTimestamp', sortDir: 'asc'  },
  { id: 'price-asc',  label: 'Price: low to high', sortBy: 'ListPrice',              sortDir: 'asc'  },
  { id: 'price-desc', label: 'Price: high to low', sortBy: 'ListPrice',              sortDir: 'desc' },
];
// Older links used days-on-market sorts, which are the same two orders
const sortFromURL = () => {
  const id = new URLSearchParams(window.location.search).get('sort') || 'relevance';
  return { 'dom-asc': 'newest', 'dom-desc': 'oldest' }[id] || id;
};

// ── Sort dropdown ─────────────────────────────────────────────────────────────
function SortDropdown({ current, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const opt = SORT_OPTIONS.find(o => o.id === current) || SORT_OPTIONS[0];

  useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  return (
    <div ref={ref} style={{ position:'relative', flexShrink:0 }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          display:'flex', alignItems:'center', gap:5,
          height:32, padding:'0 10px', borderRadius:7,
          border:'1px solid rgba(255,255,255,.14)',
          background:'rgba(255,255,255,.05)',
          color:'rgba(255,255,255,.7)', fontSize:12, fontWeight:500,
          cursor:'pointer', fontFamily:'inherit', whiteSpace:'nowrap',
        }}
      >
        <i className="ti ti-arrows-sort" style={{ fontSize:12 }}/>
        Sort: {opt.label}
        <i className={`ti ti-chevron-${open ? 'up' : 'down'}`} style={{ fontSize:10, marginLeft:2 }}/>
      </button>

      {open && (
        <div style={{
          position:'absolute', top:'calc(100% + 4px)', right:0, zIndex:400,
          background:'#161719', border:'1px solid rgba(255,255,255,.12)',
          borderRadius:8, boxShadow:'0 8px 24px rgba(0,0,0,.55)',
          minWidth:200, overflow:'hidden',
        }}>
          {SORT_OPTIONS.map((o, i) => {
            const active = o.id === current;
            return (
              <div
                key={o.id}
                onMouseDown={e => { e.preventDefault(); onChange(o.id); setOpen(false); }}
                style={{
                  padding:'9px 14px', fontSize:12, cursor:'pointer',
                  display:'flex', alignItems:'center', gap:8,
                  background: active ? 'rgba(0,180,168,.1)' : 'transparent',
                  color: active ? '#00B4A8' : 'rgba(255,255,255,.75)',
                  borderBottom: i < SORT_OPTIONS.length - 1 ? '1px solid rgba(255,255,255,.05)' : 'none',
                  fontWeight: active ? 600 : 400,
                }}
              >
                {active && <i className="ti ti-check" style={{ fontSize:11, flexShrink:0 }}/>}
                {!active && <span style={{ width:11, flexShrink:0 }}/>}
                {o.label}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function ListingsPage() {
  const { listings, total, pages, page, filters, loading, error,
          applyWith, resetFilters, goToPage } = useListings(urlToApiFilters());
  const { saved, toggleSave, isSaved, clearAll } = useCompare();
  const navigate = useNavigate();

  const [modalOpen,  setModalOpen]  = useState(false);
  const [viewMode,   setViewMode]   = useState('grid');
  const [sortId,     setSortId]     = useState(sortFromURL);
  const [vowOpen,    setVowOpen]    = useState(false);
  const [hasVOW,     setHasVOW]     = useState(() => getVOWSession());
  const [search,     setSearch]     = useState(() => placeFromURL().label);
  const [acOpen,     setAcOpen]     = useState(false);
  const [acIdx,      setAcIdx]      = useState(-1);

  // modal state mirrors what's currently applied (for pre-populating on re-open)
  const [modalValues, setModalValues] = useState(() => urlToModal());

  const searchWrapRef  = useRef(null);
  const staticSuggestions  = suggestPlaces(search);
  const addressResults     = useAddressSearch(search);
  // Merge: address results first when query looks specific, static suggestions after (deduped by label)
  const addressLabels = new Set(addressResults.map(r => r.label));
  const suggestions = [
    ...addressResults,
    ...staticSuggestions.filter(s => !addressLabels.has(s.label)),
  ].slice(0, 14);

  const commitSuggestion = useCallback(s => {
    setAcOpen(false); setAcIdx(-1);

    // Direct-navigate to listing detail page — don't touch filter state
    if (s.type === 'listing') {
      navigate(`/listing/${s.listingKey}`);
      return;
    }

    setSearch(s.label);
    applyWith(s.patch);
    // Keep the Filters panel in step, otherwise its Apply button would drop the place
    const next = { ...modalValues, place: s };
    setModalValues(next);
    const qs = modalToURL(next, sortId);
    window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname);
  }, [applyWith, navigate, modalValues, sortId]);

  const handleSearch = e => {
    e.preventDefault();
    commitSuggestion(resolvePlace(search));
  };

  const handleSearchKey = e => {
    if (!acOpen || !suggestions.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setAcIdx(i => Math.min(i+1, suggestions.length-1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setAcIdx(i => Math.max(i-1, -1)); }
    else if (e.key === 'Enter' && acIdx >= 0) { e.preventDefault(); commitSuggestion(suggestions[acIdx]); }
    else if (e.key === 'Escape') { setAcOpen(false); setAcIdx(-1); }
  };

  useEffect(() => {
    const h = e => { if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) setAcOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const handleVOWSuccess = () => { setHasVOW(true); setVowOpen(false); };

  // ── Apply filters from modal ────────────────────────────────────────────────
  const handleApplyFilters = useCallback(m => {
    const pt = PROP_TYPES.find(p => p.id === m.propType) || PROP_TYPES[0];
    const sortOpt = SORT_OPTIONS.find(o => o.id === sortId) || SORT_OPTIONS[0];
    applyWith({
      transactionType: pt.tx,
      propertyType:    pt.pt,
      minPrice:        m.minPrice,
      maxPrice:        m.maxPrice,
      minBeds:         m.beds,
      minBaths:        m.baths,
      minParking:      m.parking,
      structures:      m.structures.join(','),
      propertySubType: '',   // structures supersedes legacy propertySubType
      sortBy:          sortOpt.sortBy,
      sortDir:         sortOpt.sortDir,
      ...(m.place || EMPTY_PLACE).patch,
    });
    setModalValues(m);
    setSearch(m.place?.label || '');
    const qs = modalToURL(m, sortId);
    window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname);
  }, [applyWith, sortId]);

  const handleReset = useCallback(() => {
    resetFilters();
    setModalValues(DEFAULT_MODAL);
    setSearch('');
    setSortId('relevance');
    window.history.replaceState(null, '', window.location.pathname);
  }, [resetFilters]);

  const handleSort = useCallback(id => {
    setSortId(id);
    const opt = SORT_OPTIONS.find(o => o.id === id) || SORT_OPTIONS[0];
    applyWith({ sortBy: opt.sortBy, sortDir: opt.sortDir });
    // Update URL
    const sp = new URLSearchParams(window.location.search);
    if (id === 'relevance') sp.delete('sort'); else sp.set('sort', id);
    window.history.replaceState(null, '', sp.toString() ? `?${sp}` : window.location.pathname);
  }, [applyWith]);

  const isLease   = filters.transactionType === 'For Lease';
  const activeCount = countActive(modalValues);

  return (
    <>
      {/* ── Nav ───────────────────────────────────────────────────────── */}
      <header className="mp-nav" role="banner">
        <Link to="/" className="mp-nav__logo" style={{ display:'flex', alignItems:'center', gap:8, textDecoration:'none' }}>
          <img src={propediaLogo} alt="Propedia" style={{ height:40, width:'auto', display:'block' }} />
          <span className="mp-nav__wordmark" style={{ fontSize:18, fontWeight:700, color:'#00B4A8', letterSpacing:'-.02em' }}>Propedia</span>
        </Link>

        <div ref={searchWrapRef} style={{ position:'relative', flex:1, minWidth:0 }}>
          <form className="mp-nav__search" onSubmit={handleSearch} role="search">
            <span className="mp-nav__search-icon" aria-hidden="true"><SearchIcon /></span>
            <input
              type="search"
              placeholder="City, neighbourhood, street or postal code…"
              value={search}
              onChange={e => { setSearch(e.target.value); setAcOpen(true); setAcIdx(-1); }}
              onKeyDown={handleSearchKey}
              onFocus={() => search.length >= 2 && setAcOpen(true)}
              aria-label="Search listings"
              aria-autocomplete="list"
              aria-expanded={acOpen && suggestions.length > 0}
              autoComplete="off"
            />
            <button type="submit" className="mp-nav__search-btn">Search</button>
          </form>

          {/* Autocomplete dropdown */}
          {acOpen && search.length >= 2 && (
            <div style={{
              position:'absolute', top:'calc(100% + 4px)', left:0, minWidth:'max(100%, min(320px, calc(100vw - 84px)))', maxWidth:'calc(100vw - 84px)', zIndex:500,
              background:'#161719', border:'1px solid rgba(255,255,255,.12)', borderRadius:8,
              boxShadow:'0 8px 24px rgba(0,0,0,.5)', overflow:'hidden',
            }}>
              {suggestions.length === 0 ? (
                <div style={{ padding:'10px 14px', fontSize:12, color:'rgba(255,255,255,.3)' }}>No suggestions</div>
              ) : suggestions.map((s, i) => {
                const isListing = s.type === 'listing';
                const isActive  = i === acIdx;
                const statusColor = s.status !== 'Active' ? 'rgba(248,113,113,.9)' : 'rgba(52,211,153,.9)';
                return (
                  <div
                    key={isListing ? `listing-${s.listingKey}` : `${s.type}-${s.key}`}
                    onMouseDown={e => { e.preventDefault(); commitSuggestion(s); }}
                    onMouseEnter={() => setAcIdx(i)}
                    style={{
                      padding:'9px 14px', fontSize:13, cursor:'pointer', display:'flex',
                      alignItems:'center', gap:8,
                      background: isActive ? 'rgba(0,180,168,.12)' : 'transparent',
                      color: isActive ? '#00B4A8' : 'rgba(255,255,255,.8)',
                      borderBottom: i < suggestions.length - 1 ? '1px solid rgba(255,255,255,.05)' : 'none',
                    }}
                  >
                    <i className={`ti ${TYPE_ICON[s.type] || 'ti-map-pin'}`}
                       style={{ fontSize:12, color: isActive ? '#00B4A8' : isListing ? 'rgba(255,255,255,.5)' : 'rgba(255,255,255,.3)', flexShrink:0, width:14, textAlign:'center' }}/>
                    <span style={{ flex:1, minWidth:0, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                      {s.label}
                      {!isListing && s.city ? <span style={{ color:'rgba(255,255,255,.35)', marginLeft:4, fontSize:11 }}>· {s.city}</span> : null}
                    </span>
                    {isListing ? (
                      <span style={{ fontSize:10, fontWeight:600, padding:'2px 6px', borderRadius:3, background: s.status !== 'Active' ? 'rgba(248,113,113,.15)' : 'rgba(52,211,153,.15)', color: statusColor, flexShrink:0 }}>
                        {s.status}
                      </span>
                    ) : (
                      <span style={{ fontSize:10, color:'rgba(255,255,255,.22)', flexShrink:0 }}>{s.display}</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Filters button */}
        <button
          onClick={() => setModalOpen(true)}
          aria-haspopup="dialog"
          style={{
            display:'flex', alignItems:'center', gap:6,
            height:36, padding:'0 14px', borderRadius:8,
            border:`1.5px solid ${activeCount > 0 ? '#00B4A8' : 'rgba(255,255,255,.18)'}`,
            background: activeCount > 0 ? 'rgba(0,180,168,.15)' : 'rgba(255,255,255,.05)',
            color: activeCount > 0 ? '#00B4A8' : 'rgba(255,255,255,.7)',
            fontSize:13, fontWeight:600, cursor:'pointer', fontFamily:'inherit',
            whiteSpace:'nowrap', flexShrink:0,
          }}
        >
          <i className="ti ti-adjustments-horizontal" style={{ fontSize:14 }} aria-hidden="true"/>
          Filters{activeCount > 0 ? ` (${activeCount})` : ''}
        </button>

        <div className="mp-nav__right">
          {!hasVOW
            ? <button className="mp-nav__signup" onClick={() => setVowOpen(true)}>Sold prices: coming soon</button>
            : <span className="mp-nav__vow"><i className="ti ti-circle-check" style={{fontSize:13,verticalAlign:-2}} aria-hidden="true"/> On the early-access list</span>
          }
        </div>
      </header>

      {/* ── Main ─────────────────────────────────────────────────────── */}
      <div className="listings-page">
        <main className="listings-main" id="main-content" role="main">

          {/* Toolbar */}
          <div className="listings-toolbar">
            <span className="listings-count">
              {loading ? 'Searching…'
                : error   ? <span style={{ color:'var(--red)' }}>Error loading listings</span>
                : <><strong>{total.toLocaleString()}</strong> {isLease ? 'rentals' : 'homes'} for {isLease ? 'lease' : 'sale'} {placeText(modalValues.place)}</>
              }
            </span>
            <div style={{ display:'flex', alignItems:'center', gap:8 }}>
              <div className="view-toggle" role="group" aria-label="View mode">
                <button className={`view-btn${viewMode==='grid'?' active':''}`} onClick={() => setViewMode('grid')} aria-label="Grid view" aria-pressed={viewMode==='grid'} title="Grid"><GridIcon /></button>
                <button className={`view-btn${viewMode==='list'?' active':''}`} onClick={() => setViewMode('list')} aria-label="List view" aria-pressed={viewMode==='list'} title="List"><ListIcon /></button>
                <button className="view-btn" onClick={() => navigate('/map')} aria-label="Map view" title="Map" style={{ display:'flex', alignItems:'center', gap:4, width:'auto', padding:'0 10px', fontSize:11, whiteSpace:'nowrap' }}>
                  <i className="ti ti-map-2" style={{ fontSize:13 }}/>Map
                </button>
                <button className="view-btn" onClick={() => navigate('/mapsearch')} aria-label="Draw map search" title="Draw to search" style={{ display:'flex', alignItems:'center', gap:4, width:'auto', padding:'0 10px', fontSize:11, whiteSpace:'nowrap' }}>
                  <i className="ti ti-pencil" style={{ fontSize:13 }}/>Draw
                </button>
              </div>
              <SortDropdown current={sortId} onChange={handleSort}/>
            </div>
          </div>

          {/* Grid */}
          {error && !loading ? (
            <div className="listings-empty" role="alert">
              <i className="listings-empty__icon ti ti-alert-triangle" aria-hidden="true"/>
              <h2>Something went wrong</h2><p>{error}</p>
              <button className="reset-btn" onClick={handleReset}>Reset &amp; try again</button>
            </div>
          ) : (
            <div className={`listings-grid${viewMode==='list' ? ' listings-grid--list' : ''}`} aria-busy={loading} aria-live="polite">
              {loading
                ? Array.from({ length: 8 }).map((_, i) => <ListingCardSkeleton key={i}/>)
                : listings.length === 0
                ? (
                  <div className="listings-empty">
                    <i className="listings-empty__icon ti ti-search" aria-hidden="true"/>
                    <h2>No listings found</h2>
                    <p>Try widening your search or clearing all filters.</p>
                    <button className="reset-btn" onClick={handleReset}>Clear all filters</button>
                  </div>
                )
                : listings.map(l => (
                  <ListingCard key={l.ListingKey} listing={l} isSaved={isSaved(l.ListingKey)}
                    onSave={toggleSave} listView={viewMode==='list'}/>
                ))
              }
            </div>
          )}

          {!loading && !error && <Pagination page={page} pages={pages} onPageChange={goToPage}/>}

          {/* Compliance */}
          <div className="mp-compliance" role="contentinfo">
            <p>Listing data provided by the Toronto Regional Real Estate Board (TRREB) through PropTx · IDX Agreement #1860304 · Data refreshed daily · The trademarks MLS®, Multiple Listing Service® and the associated logos are owned by The Canadian Real Estate Association (CREA). Not intended to solicit properties already listed.</p>
            <p>Propedia is operated by <strong>Anirudha Warhadpande</strong>, Salesperson · HomeLife Miracle Realty Ltd., Brokerage · 1339 Matheson Blvd E, Mississauga ON L4W 1R1 · RECO #6011384 · TRREB #6008999 · <a href="tel:+16478035288" style={{ color:'inherit' }}>647-803-5288</a> · <a href="/privacy" style={{ color:'inherit' }}>Privacy policy</a> · <a href="/terms" style={{ color:'inherit' }}>Terms of use</a></p>
          </div>
        </main>
      </div>

      {/* Compare bar */}
      <CompareBar saved={saved} onRemove={toggleSave} onClear={clearAll}/>

      {/* VOW wall */}
      {vowOpen && <VOWSignupWall trigger="general" onSuccess={handleVOWSuccess} onDismiss={() => setVowOpen(false)}/>}

      {/* Filter modal */}
      <FilterModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onApply={handleApplyFilters}
        initialValues={modalValues}
      />
    </>
  );
}
