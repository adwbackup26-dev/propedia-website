// src/hooks/useListings.js — data hook with full filter/sort/pagination state

import { useState, useEffect, useCallback, useRef } from 'react';
import { MAX_HOMES as MAX_PICKS } from '../../lib/limits.js';

export const DEFAULT_FILTERS = {
  transactionType: 'For Sale',
  propertyType:    'Residential',
  minPrice:        '',
  maxPrice:        '',
  beds:            '',
  baths:           '',
  parking:         '',
  entire:          '',
  minSize:         '',
  structures:      '',
  propertySubType: '',
  city:            '',
  postalCode:      '',
  community:       '',
  near:            '',
  number:          '',
  unit:            '',
  cross:           '',
  search:          '',
  homes:           '',
  sortBy:          'ModificationTimestamp',
  sortDir:         'desc',
};

const PAGE_SIZE = 20;

export function useListings(initialFilters = DEFAULT_FILTERS) {
  const [filters, setFiltersState]   = useState(initialFilters);
  const [applied, setApplied]        = useState(initialFilters);
  const [page, setPage]              = useState(1);
  const [listings, setListings]      = useState([]);
  const [total, setTotal]            = useState(0);
  const [note, setNote]              = useState(null);   // an address search that had to look wider
  const [pages, setPages]            = useState(0);
  const [loading, setLoading]        = useState(false);
  const [error, setError]            = useState(null);
  const abortRef = useRef(null);

  const fetchListings = useCallback(async (f, p) => {
    if (abortRef.current) abortRef.current.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true); setError(null);
    const params = new URLSearchParams({ page: p, limit: PAGE_SIZE,
      ...Object.fromEntries(Object.entries(f).filter(([,v]) => v !== '')) });
    try {
      const res = await fetch(`/api/listings?${params}`, { signal: ctrl.signal });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `HTTP ${res.status}`);
      const data = await res.json();
      setListings(data.listings || []);
      setTotal(data.total || 0);
      setNote(data.note || null);
      setPages(data.pages || 0);
    } catch (e) {
      if (e.name === 'AbortError') return;
      setError(e.message); setListings([]);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchListings(applied, page); }, [applied, page, fetchListings]);

  const setFilters = useCallback(patch => setFiltersState(p => ({ ...p, ...patch })), []);
  const applyFilters = useCallback(() => { setApplied(filters); setPage(1); }, [filters]);
  const applyWith = useCallback(patch => {
    setFiltersState(p => { const next = { ...p, ...patch }; setApplied(next); return next; });
    setPage(1);
  }, []);
  const resetFilters = useCallback(() => { setFiltersState(DEFAULT_FILTERS); setApplied(DEFAULT_FILTERS); setPage(1); }, []);
  /** Every home in this search, not only this page, up to max. Throws if any part cannot load. */
  const fetchAll = useCallback(async max => {
    const size = 50, pagesOf = Math.ceil(Math.min(total, max) / size);
    const params = Object.fromEntries(Object.entries(applied).filter(([, v]) => v !== ''));
    const parts = await Promise.all(Array.from({ length: pagesOf }, async (_, i) => {
      const r = await fetch(`/api/listings?${new URLSearchParams({ ...params, page: i + 1, limit: size })}`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return (await r.json()).listings || [];
    }));
    return [...new Map(parts.flat().map(l => [l.ListingKey, l])).values()].slice(0, max);
  }, [applied, total]);
  const goToPage = useCallback(p => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }); }, []);

  return { listings, total, note, pages, page, filters, applied, fetchAll, loading, error, setFilters, applyFilters, applyWith, resetFilters, goToPage };
}

export function getVOWSession() {
  try {
    if (localStorage.getItem('propedia_vow') === '1') return true;
  } catch { /* localStorage blocked (private mode, quota, ITP) */ }
  // Fall back to cookie written by setVOWSession
  try {
    return document.cookie.split(';').some(c => c.trim().startsWith('propedia_vow=1'));
  } catch { return false; }
}
export function setVOWSession(prefs) {
  try { localStorage.setItem('propedia_vow', '1'); } catch { /* ignore */ }
  try {
    // Cookie as belt-and-suspenders: persists if localStorage is unavailable
    document.cookie = 'propedia_vow=1; path=/; max-age=' + (60 * 60 * 24 * 365);
    if (prefs) localStorage.setItem('propedia_prefs', JSON.stringify(prefs));
  } catch { /* ignore */ }
}
export function getUserPrefs() {
  try {
    const local = localStorage.getItem('propedia_prefs');
    if (local) return JSON.parse(local);
    // fall back to cookie written by server
    const raw = document.cookie.split(';').find(c => c.trim().startsWith('propedia_prefs='));
    if (!raw) return null;
    return JSON.parse(decodeURIComponent(raw.split('=').slice(1).join('=')));
  } catch { return null; }
}

// Homes picked for a tour or to compare. Kept on this device, so they are still there tomorrow.
export { MAX_PICKS };
const PICKS = 'propedia_picks';
const readPicks = () => { try { const v = JSON.parse(localStorage.getItem(PICKS) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
const PICK_FIELDS = ['ListingKey', 'ListingId', 'ListPrice', 'TransactionType', 'UnparsedAddress', 'StreetNumber', 'StreetName', 'UnitNumber', 'City', 'PostalCode', 'ListOfficeName'];

export function useCompare() {
  const [saved, setSaved] = useState(readPicks);
  const slim = l => Object.fromEntries(PICK_FIELDS.map(k => [k, l[k]]));
  const [full, setFull]   = useState(false);
  useEffect(() => { try { localStorage.setItem(PICKS, JSON.stringify(saved)); } catch { /* storage blocked: picks last until the page closes */ } }, [saved]);
  const isSaved = useCallback(key => saved.some(l => l.ListingKey === key), [saved]);
  const toggleSave = useCallback(listing => {
    const has = saved.some(l => l.ListingKey === listing.ListingKey);
    if (!has && saved.length >= MAX_PICKS) { setFull(true); return; }
    setFull(false);
    setSaved(has ? saved.filter(l => l.ListingKey !== listing.ListingKey)
      : [...saved, slim(listing)]);
  }, [saved]);
  const addAll = useCallback(list => {
    const next = [...saved, ...list.filter(l => !saved.some(s => s.ListingKey === l.ListingKey)).map(slim)];
    setFull(next.length > MAX_PICKS); setSaved(next.slice(0, MAX_PICKS));
  }, [saved]);
  const removeAll = useCallback(keys => { setFull(false); setSaved(s => s.filter(l => !keys.includes(l.ListingKey))); }, []);
  const clearAll = useCallback(() => { setFull(false); setSaved([]); }, []);
  return { saved, full, toggleSave, isSaved, addAll, removeAll, clearAll };
}

/**
 * A new search starts with nothing selected, so homes from the last search are never sent by mistake.
 * Changing the sort or page, opening a home, or moving between the list and the map keeps them.
 * changed: anything that changes when the search does. The search itself is read from the web address.
 */
const SEARCH = 'propedia_search';
export const forgetSearch = () => { try { localStorage.removeItem(SEARCH); } catch { /* ignore */ } };
export function useClearOnNewSearch(changed, { saved, addAll, clearAll }) {
  const [cleared, setCleared] = useState([]);
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    sp.delete('sort'); sp.sort();
    // The list and the map show the same search. Each curated list is a search of its own
    const at = window.location.pathname, now = `${at.startsWith('/finds/') ? at : ''}${sp}`;
    let before = null;
    try { before = localStorage.getItem(SEARCH); localStorage.setItem(SEARCH, now); } catch { return; }
    if (before === now) return;
    const old = before === null ? [] : saved;
    setCleared(old);
    if (old.length) clearAll();
  }, [changed]); // eslint-disable-line react-hooks/exhaustive-deps
  return { cleared, undo: () => { addAll(cleared); setCleared([]); }, hide: () => setCleared([]) };
}
