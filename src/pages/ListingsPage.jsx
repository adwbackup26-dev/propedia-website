// src/pages/ListingsPage.jsx — Propedia marketplace homepage
// Dark theme · slim nav · filter modal · 2-column grid · photo carousel cards

import ListingNotice from '../components/ListingNotice.jsx';
import PageLinks from '../components/PageLinks.jsx';
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import FilterModal, { PROP_TYPES, DEFAULT_MODAL } from '../components/FilterModal.jsx';
import ListingCard, { ListingCardSkeleton } from '../components/ListingCard.jsx';
import TourBar from '../components/TourBar.jsx';
import VOWSignupWall from '../components/VOWSignupWall.jsx';
import Pagination from '../components/Pagination.jsx';
import SelectAll from '../components/SelectAll.jsx';
import { DEFAULT_FILTERS, useClearOnNewSearch, useListings, useCompare, getVOWSession } from '../hooks/useListings.js';
import { EMPTY_PLACE, resolvePlace, suggestPlaces, placeFromURL } from '../utils/places.js';
import { SORT_OPTIONS, isHome, sortFromURL, modalToURL, urlToModal, urlToApiFilters, placeText, nice } from '../utils/urlFilters.js';
import '../styles/listings.css';
import Wordmark from '../components/Wordmark.jsx';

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

// Nothing at the exact address: say so, say what is shown instead, and offer the homes there that a filter is hiding
function SearchNote({ note, modal, onPick }) {
  const { number, unit } = modal.place.patch, lease = modal.propType.endsWith('-rent') || modal.propType.endsWith('-lease');
  const address = nice(modal.place.label), things = lease ? 'rentals' : 'homes for sale';
  const said = {
    building: `Unit ${unit} is not listed right now. These are in the same building.`,
    street:   `No ${things} at ${address} right now${note.other ? ' with your filters' : ''}. These are on the same street.`,
    spelling: `Showing homes on ${nice(note.street || '')}, the closest name to what you typed.`,
    'spelling-number': `Showing homes at ${number} ${nice(note.street || '')}, the closest name to what you typed.`,
  }[note.kind] || (note.other ? `Homes at ${address} are hidden by your filters.` : '');
  const go = want => onPick({ ...DEFAULT_MODAL, propType: PROP_TYPES.find(p => p.pt === (PROP_TYPES.find(t => t.id === modal.propType) || PROP_TYPES[0]).pt && p.tx === want)?.id || modal.propType, place: modal.place });
  const { sale = 0, lease: rent = 0 } = note.other || {};
  return (
    <div className="search-note" role="status">
      <p>{said}</p>
      {(rent > 0 || sale > 0) && <div>
        {rent > 0 && <button onClick={() => go('For Lease')}>See {rent} {rent === 1 ? 'rental' : 'rentals'} at this address</button>}
        {sale > 0 && <button onClick={() => go('For Sale')}>See {sale} for sale at this address</button>}
      </div>}
    </div>
  );
}

// ── Pagination ────────────────────────────────────────────────────────────────
// ── active filter count for Filters button badge ──────────────────────────────
function countActive(m) {
  return [
    m.propType !== 'res-sale',
    !!m.minPrice, !!m.maxPrice,
    !!m.beds, !!m.baths, !!m.parking, m.entire && m.propType === 'res-rent', !!m.minSize && isHome(m),
    m.structures.length > 0,
  ].filter(Boolean).length;
}

// ── Sort dropdown ─────────────────────────────────────────────────────────────
function SortDropdown({ current, onChange, homes }) {
  const options = SORT_OPTIONS.filter(o => homes || !o.homesOnly);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const opt = options.find(o => o.id === current) || options[0];

  useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  return (
    <div ref={ref} style={{ position:'relative', flexShrink:0 }}>
      <button
        onClick={() => setOpen(o => !o)}
        aria-label={`Sort: ${opt.label}`} aria-expanded={open} className="sort-btn"
        style={{
          display:'flex', alignItems:'center', gap:5,
          height:44, borderRadius:10,
          border:'1px solid var(--border-md)',
          background:'#fff',
          color:'var(--ink)', fontSize:15, fontWeight:500,
          cursor:'pointer', fontFamily:'inherit', whiteSpace:'nowrap',
        }}
      >
        <i className="ti ti-arrows-sort" style={{ fontSize:12 }}/>
        <span>Sort<span className="sort-word">: {opt.label}</span></span>
        <i className={`ti ti-chevron-${open ? 'up' : 'down'}`} style={{ fontSize:12, marginLeft:2 }}/>
      </button>

      {open && (
        <div className="sort-menu" style={{
          position:'absolute', top:'calc(100% + 4px)', zIndex:400,
          background:'#fff', border:'1px solid var(--line)',
          borderRadius:10, boxShadow:'0 8px 24px rgba(20,33,61,.18)',
          minWidth:200, overflow:'hidden',
        }}>
          {options.map((o, i) => {
            const active = o.id === current;
            return (
              <div
                key={o.id}
                onMouseDown={e => { e.preventDefault(); onChange(o.id); setOpen(false); }}
                style={{
                  padding:'11px 14px', fontSize:15, cursor:'pointer',
                  display:'flex', alignItems:'center', gap:8,
                  background: active ? 'rgba(15,76,92,.1)' : 'transparent',
                  color: active ? '#0F4C5C' : 'var(--text-2)',
                  borderBottom: i < options.length - 1 ? '1px solid var(--line)' : 'none',
                  fontWeight: active ? 600 : 400,
                }}
              >
                {active && <i className="ti ti-check" style={{ fontSize:12, flexShrink:0 }}/>}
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
  const { listings, total, note, pages, page, filters, loading, error, applied, fetchAll,
          applyWith, goToPage } = useListings(urlToApiFilters());
  const { saved, full, toggleSave, isSaved, addAll, removeAll, clearAll } = useCompare();
  const last = useClearOnNewSearch(applied, { saved, addAll, clearAll });
  const [tip, setTip] = useState(() => { try { return !localStorage.getItem('propedia_tip'); } catch { return true; } });
  const hideTip = () => { setTip(false); try { localStorage.setItem('propedia_tip', '1'); } catch { /* ignore */ } };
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
  // "6100 Mont…" is an address, so show matching homes first. Otherwise places come first.
  const suggestions = [
    ...(/^\s*#?\d/.test(search) ? [...addressResults, ...staticSuggestions] : [...staticSuggestions, ...addressResults]),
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
      beds:            m.beds,
      baths:           m.baths,
      parking:         m.parking,
      entire:          m.entire && m.propType === 'res-rent' ? '1' : '',
      minSize:         isHome(m) ? m.minSize : '',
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
    applyWith({ ...DEFAULT_FILTERS, ...EMPTY_PLACE.patch });
    setModalValues(DEFAULT_MODAL);
    setSearch('');
    setSortId('relevance');
    window.history.replaceState(null, '', window.location.pathname);
  }, [applyWith]);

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
        <Wordmark/>

        <div ref={searchWrapRef} className="mp-nav__find">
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
              position:'absolute', top:'calc(100% + 4px)', left:0, minWidth:'100%', maxWidth:'calc(100vw - 28px)', zIndex:500,
              background:'#fff', border:'1px solid var(--line)', borderRadius:10,
              boxShadow:'0 8px 24px rgba(20,33,61,.18)', overflow:'hidden',
            }}>
              {suggestions.length === 0 ? (
                <div style={{ padding:'10px 14px', fontSize:13, color:'var(--text-2)' }}>No suggestions</div>
              ) : suggestions.map((s, i) => {
                const isListing = s.type === 'listing';
                const isActive  = i === acIdx;
                const statusColor = 'var(--ink)';
                return (
                  <div
                    key={isListing ? `listing-${s.listingKey}` : `${s.type}-${s.key}`}
                    onMouseDown={e => { e.preventDefault(); commitSuggestion(s); }}
                    onMouseEnter={() => setAcIdx(i)}
                    style={{
                      padding:'11px 14px', fontSize:15, cursor:'pointer', display:'flex',
                      alignItems:'center', gap:8,
                      background: isActive ? 'rgba(15,76,92,.12)' : 'transparent',
                      color: isActive ? '#0F4C5C' : 'var(--text-2)',
                      borderBottom: i < suggestions.length - 1 ? '1px solid var(--line)' : 'none',
                    }}
                  >
                    <i className={`ti ${TYPE_ICON[s.type] || 'ti-map-pin'}`}
                       style={{ fontSize:13, color: isActive ? '#0F4C5C' : isListing ? 'var(--cream)' : 'var(--cream)', flexShrink:0, width:14, textAlign:'center' }}/>
                    <span style={{ flex:1, minWidth:0, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                      {s.label}
                      {!isListing && s.city ? <span style={{ color:'var(--text-2)', marginLeft:4, fontSize:13 }}>· {s.city}</span> : null}
                    </span>
                    {isListing ? (
                      <span style={{ fontSize:13, fontWeight:600, padding:'2px 6px', borderRadius:6, background: 'var(--cream)', color: statusColor, flexShrink:0 }}>
                        {s.status}
                      </span>
                    ) : (
                      <span style={{ fontSize:13, color:'var(--text-2)', flexShrink:0 }}>{s.display}</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <Link to="/finds" className="mp-nav__finds">Hot Picks</Link>

        {/* Filters button */}
        <button className={`mp-nav__filters${activeCount > 0 ? ' active' : ''}`} onClick={() => setModalOpen(true)} aria-haspopup="dialog">
          <i className="ti ti-adjustments-horizontal" aria-hidden="true"/>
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
            <h1 className="listings-count">
              {loading ? 'Searching…'
                : error   ? 'Homes could not load'
                : <><strong>{total.toLocaleString()}</strong> {isLease ? 'rentals' : 'homes'} for {isLease ? 'lease' : 'sale'} {placeText(modalValues.place, note)}</>
              }
            </h1>
            <div className="toolbar-row">
              <div className="view-toggle" role="group" aria-label="View mode">
                <button className={`view-btn${viewMode==='grid'?' active':''}`} onClick={() => setViewMode('grid')} aria-label="Grid view" aria-pressed={viewMode==='grid'} title="Grid"><GridIcon /></button>
                <button className={`view-btn${viewMode==='list'?' active':''}`} onClick={() => setViewMode('list')} aria-label="List view" aria-pressed={viewMode==='list'} title="List"><ListIcon /></button>
                <button className="view-btn view-btn--map" onClick={() => navigate(`/map${window.location.search}`)} aria-label="Map view" title="See these homes on a map">
                  <i className="ti ti-map-2" style={{ fontSize:14 }}/>Map
                </button>
              </div>
              <SortDropdown homes={isHome(modalValues)} current={sortId} onChange={handleSort}/>
              {!loading && !error && total > 1 && <SelectAll key={JSON.stringify(applied)} total={total} fetchAll={fetchAll} isSaved={isSaved} addAll={addAll} removeAll={removeAll}/>}
            </div>
          </div>

          {note && !loading && !error && <SearchNote note={note} modal={modalValues} onPick={handleApplyFilters}/>}

          {tip && saved.length === 0 && !loading && listings.length > 0 && (
            <div className="tour-tip">
              <p><strong>See several homes in one go.</strong> Tap Select on the homes you like, or pick up to 100 at once, then share them or book one tour.</p>
              <button onClick={hideTip} aria-label="Hide this tip">×</button>
            </div>
          )}

          {/* Grid */}
          {error && !loading ? (
            <div className="listings-empty" role="alert">
              <i className="listings-empty__icon ti ti-alert-triangle" aria-hidden="true"/>
              <h2>We can't reach the listings</h2><p>Please try again in a minute. Your search and filters are still here.</p>
              <button className="reset-btn" onClick={() => applyWith({})}>Try again</button>
            </div>
          ) : (
            <div className={`listings-grid${viewMode==='list' ? ' listings-grid--list' : ''}`} aria-busy={loading} aria-live="polite">
              {loading
                ? Array.from({ length: 8 }).map((_, i) => <ListingCardSkeleton key={i}/>)
                : listings.length === 0
                ? (
                  <div className="listings-empty">
                    <i className="listings-empty__icon ti ti-search" aria-hidden="true"/>
                    <h2>No homes match this search</h2>
                    <p>Try fewer filters, a wider price range or a nearby area.</p>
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
          {!loading && !error && !modalValues.place?.label && <button className="wide-link" onClick={() => commitSuggestion(resolvePlace('All of Ontario'))}>Looking outside the GTA? Search all of Ontario</button>}

          <PageLinks/>

          {/* Compliance */}
          <div className="mp-compliance" role="contentinfo">
            <p>Listing data provided by the Toronto Regional Real Estate Board (TRREB) through PropTx · IDX Agreement #1860304 · Data refreshed daily · The trademarks MLS®, Multiple Listing Service® and the associated logos are owned by The Canadian Real Estate Association (CREA). The trademark REALTOR® is controlled by CREA and identifies real estate professionals who are members of CREA. Not intended to solicit properties already listed.</p>
            <p><ListingNotice/></p>
            <p>Propedia is operated by <strong>Anirudha Warhadpande</strong>, REALTOR® · HomeLife Miracle Realty Ltd., Brokerage · 1339 Matheson Blvd E, Mississauga ON L4W 1R1 · RECO #6011384 · TRREB #6008999 · <a href="tel:+16478035288">647-803-5288</a> · <a href="/privacy">Privacy policy</a> · <a href="/terms">Terms of use</a></p>
          </div>
        </main>
      </div>

      {/* Compare bar */}
      <TourBar saved={saved} full={full} onRemove={toggleSave} onClear={clearAll} last={last}/>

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
