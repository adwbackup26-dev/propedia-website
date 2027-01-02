// The web address holds the whole search, so the list, the map, Back and shared links all agree.

import { PROP_TYPES } from '../components/FilterModal.jsx';
import { DEFAULT_FILTERS as DEFAULT_FILTERS_SHAPE } from '../hooks/useListings.js';
import { placeFromURL } from './places.js';
import { GTA_CITIES } from '../data/places.js';

// ── Sort options ──────────────────────────────────────────────────────────────
export const SORT_OPTIONS = [
  { id: 'relevance',  label: 'Recently updated',   sortBy: 'ModificationTimestamp',  sortDir: 'desc' },
  { id: 'newest',     label: 'Newest listed',      sortBy: 'OriginalEntryTimestamp', sortDir: 'desc' },
  { id: 'oldest',     label: 'Longest on market',  sortBy: 'OriginalEntryTimestamp', sortDir: 'asc'  },
  { id: 'price-asc',  label: 'Price: low to high', sortBy: 'ListPrice',              sortDir: 'asc'  },
  { id: 'price-desc', label: 'Price: high to low', sortBy: 'ListPrice',              sortDir: 'desc' },
  { id: 'size-desc',  label: 'Size: largest first',  sortBy: 'Size',               sortDir: 'desc', homesOnly: true },
  { id: 'size-asc',   label: 'Size: smallest first', sortBy: 'Size',               sortDir: 'asc',  homesOnly: true },
];
// Older links used days-on-market sorts, which are the same two orders
export const sortFromURL = () => {
  const id = new URLSearchParams(window.location.search).get('sort') || 'relevance';
  return { 'dom-asc': 'newest', 'dom-desc': 'oldest' }[id] || id;
};

// Commercial listings have no home size
export const isHome = m => m.propType.startsWith('res-');

// ── URL ↔ modal state helpers ─────────────────────────────────────────────────
export function modalToURL(m, sort) {
  const sp = new URLSearchParams();
  if (m.propType   !== 'res-sale') sp.set('pt',       m.propType);
  if (m.minPrice)                  sp.set('minPrice',  m.minPrice);
  if (m.maxPrice)                  sp.set('maxPrice',  m.maxPrice);
  if (m.beds)                      sp.set('beds',      m.beds);
  if (m.baths)                     sp.set('baths',     m.baths);
  if (m.parking)                   sp.set('parking',   m.parking);
  if (m.entire && m.propType === 'res-rent') sp.set('entire', '1');
  if (m.minSize && isHome(m))      sp.set('size',      m.minSize);
  if (m.structures.length)         sp.set('st',        m.structures.join(','));
  if (m.place?.key)                sp.set('place',     m.place.key);
  if (sort && sort !== 'relevance') sp.set('sort', sort);
  return sp.toString();
}

export function urlToModal() {
  const sp = new URLSearchParams(window.location.search);
  const stRaw = sp.get('st') || '';
  return {
    propType:   sp.get('pt')       || 'res-sale',
    minPrice:   sp.get('minPrice') || '',
    maxPrice:   sp.get('maxPrice') || '',
    beds:       sp.get('beds')     || '',
    baths:      sp.get('baths')    || '',
    parking:    sp.get('parking')  || '',
    entire:     sp.get('entire') === '1',
    minSize:    ['700', '1000', '1500', '2000', '2500'].includes(sp.get('size')) ? sp.get('size') : '',
    structures: stRaw ? stRaw.split(',').filter(Boolean) : [],
    place:      placeFromURL(sp),
  };
}

export function urlToApiFilters() {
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
    beds:            m.beds,
    baths:           m.baths,
    parking:         m.parking,
    entire:          m.entire && m.propType === 'res-rent' ? '1' : '',
    minSize:         isHome(m) ? m.minSize : '',
    structures:      m.structures.join(','),
    ...m.place.patch,
    sortBy:          sortOpt.sortBy,
    sortDir:         sortOpt.sortDir,
  };
}

export const nice = s => s.replace(/(^|[\s-])([a-z])/g, (_, a, b) => a + b.toUpperCase());   // '4011 brickstone mews' → '4011 Brickstone Mews'

// "in Port Credit, Mississauga", "near Yonge & Bloor", or "across the GTA" when no place is chosen
// note: what /api/listings did when the exact address had nothing (lib/findhomes.js)
export function placeText(p, note) {
  if (note?.kind) return ['building', 'spelling-number'].includes(note.kind) ? `at ${p.patch.number} ${nice(note.street)}` : `on ${nice(note.street)}`;
  if (!p?.label || p.patch.city === GTA_CITIES) return 'across the GTA';
  if (p.label === 'All of Ontario') return 'across Ontario';
  if (p.type === 'address') return `at ${nice(p.label)}`;
  return `${['road', 'intersection'].includes(p.type) ? 'near' : p.type === 'other' ? 'matching' : 'in'} ${p.type === 'hood' ? p.key : p.label}`;
}

