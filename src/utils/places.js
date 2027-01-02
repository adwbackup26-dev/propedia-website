// Turns what a visitor types or picks ("Port Credit", "Yonge & Bloor", "L5N") into the
// filters the listings API understands. Used by the search box and the Filters panel.

import { COMMUNITIES, ALIASES, CITIES, REGIONS, GTA_CITIES, ROADS, INTERSECTIONS, LANDMARKS } from '../data/places.js';
import { readAddress, streetOnly } from '../../lib/address.js';

export const EMPTY_PATCH = { city: '', community: '', near: '', search: '', cross: '', postalCode: '', number: '', unit: '' };
// No place chosen: show the GTA. "All of Ontario" is a place people can pick.
export const EMPTY_PLACE = { label: '', key: '', type: '', display: '', city: '', patch: { ...EMPTY_PATCH, city: GTA_CITIES } };

const SUFFIX = /\s+(st|street|rd|road|ave|avenue|dr|drive|blvd|boulevard|cres|crescent|crt|ct|court|ln|lane|pl|place|terr|terrace|cir|circle|trl|trail|pkwy|parkway|way)\.?(\s+(n|s|e|w|north|south|east|west))?$/i;
function streetName(s) { return s.trim().replace(SUFFIX, '').trim(); }

// key is what goes in the web address. Neighbourhoods carry their city, because
// names such as Lakeview exist in more than one.
const place = (label, type, display, city, patch, key = label) =>
  ({ label, type, display, city, key, patch: { ...EMPTY_PATCH, ...patch } });

const cleanName = n => n.replace(/^\d{4} - (?:[A-Z]{2} )?/, '');   // '1007 - GA Glen Abbey' → 'Glen Abbey'
const cityText  = c => c.replace(/\|/g, ' and ');

const hoods = ALIASES.map(([label, city, names]) =>
  place(label, 'hood', 'Neighbourhood', cityText(city), { city, community: names }, `${label}, ${cityText(city)}`));
const taken = new Set(hoods.map(h => h.key));
for (const [city, names] of Object.entries(COMMUNITIES)) {
  for (const n of names) {
    const label = cleanName(n);
    if (!taken.has(`${label}, ${city}`)) hoods.push(place(label, 'hood', 'Neighbourhood', city, { city, community: n }, `${label}, ${city}`));
  }
}

// Order matters: when two places share a name, the first one wins
export const PLACES = [
  ...CITIES.map(([label, city]) => place(label, 'city', city.startsWith('Toronto ') ? 'Toronto district' : 'City', '', { city })),
  ...REGIONS.map(([label, city]) => place(label, 'region', 'Region', '', { city })),
  ...hoods,
  ...LANDMARKS.map(([label, city, street]) => place(label, 'landmark', 'Landmark', city, { city, search: street })),
  ...ROADS.map(([label, city, street]) => place(label, 'road', 'Road', city, { city, search: street }, city ? `${label}, ${city}` : label)),
  ...INTERSECTIONS.map(([label, city]) => place(label, 'intersection', 'Intersection', city, { city, cross: label.split(' & ').map(streetName).join('|') })),
];

const POSTAL = /^[a-z]\d[a-z](\s*\d[a-z]\d)?$/i;
const postalPlace = raw => {
  const code = raw.replace(/\s/g, '').toUpperCase();
  return place(code, 'postal', 'Postal code', '', { postalCode: code });
};

/** Text → place. Always returns something usable; empty text returns EMPTY_PLACE. */
export function resolvePlace(text) {
  const raw = (text || '').trim().replace(/\s+/g, ' ');
  if (!raw) return EMPTY_PLACE;
  if (POSTAL.test(raw)) return postalPlace(raw);

  // "Milton, ON" → "Milton", but "All of Ontario" is a place of its own
  const name  = PLACES.some(p => p.key.toLowerCase() === raw.toLowerCase()) ? raw : raw.replace(/[\s,]+(on|ont|ontario)\.?$/i, '').trim();
  const lower = name.toLowerCase();
  const exact = PLACES.find(p => p.key.toLowerCase() === lower) || PLACES.find(p => p.label.toLowerCase() === lower);
  if (exact) return exact;

  // "Main St, Milton": use the city after the comma if we know it
  const [first, second = ''] = name.split(',').map(t => t.trim());
  const inCity = PLACES.find(p => p.type === 'city' && p.label.toLowerCase() === second.toLowerCase());
  const city   = inCity ? inCity.patch.city : '';

  // "4011 Brickstone Mews", "4307-4011 Brickstone Mews, Mississauga": a building
  const addr = readAddress(raw, CITIES.map(([label]) => label));
  if (addr) {
    const at = addr.place && PLACES.find(p => p.type === 'city' && p.label.toLowerCase() === addr.place.toLowerCase());
    return place(raw, 'address', 'Address', '', { city: at ? at.patch.city : '', near: addr.street, number: addr.number, unit: addr.unit });
  }

  const corner = first.split(/\s+(?:&|and|at)\s+|\s*&\s*/i).map(streetName).filter(Boolean);
  if (corner.length === 2) return place(raw, 'intersection', 'Intersection', '', { city, cross: corner.join('|') });

  // Anything else: a street or neighbourhood name, without the house number or suffix
  const near = streetOnly(first);
  return place(raw, 'other', '', '', { city, near });
}

/** Suggestions for the dropdown, best matches first. */
export function suggestPlaces(text, max = 8) {
  const q = (text || '').toLowerCase().trim();
  if (q.length < 2) return [];
  const postal = /^[a-z]\d[a-z]/i.test(q) && q.length <= 7 ? [postalPlace(q)] : [];
  const rank   = p => (p.label.toLowerCase().startsWith(q) ? 0 : 1);
  const found  = PLACES.filter(p => p.label.toLowerCase().includes(q)).sort((a, b) => rank(a) - rank(b));
  return [...postal, ...found].slice(0, max);
}

/** Web address → place. Also reads the older ?city=, ?search= and ?postal= links. */
export function placeFromURL(sp = new URLSearchParams(window.location.search)) {
  const city = sp.get('city') || '', search = sp.get('search') || '', postal = sp.get('postal') || '';
  if (sp.get('place')) return resolvePlace(sp.get('place'));
  if (postal) return postalPlace(postal);
  if (search) return resolvePlace(city ? `${search}, ${city}` : search);
  if (!city)  return EMPTY_PLACE;
  const old = { 'Toronto W': 'Etobicoke', 'Toronto E': 'Scarborough', 'Toronto C': 'North York', 'Toronto E0': 'East York' }[city];
  const p   = resolvePlace(old || city);
  return p.type === 'other' ? place(city, 'city', 'City', '', { city }) : p;
}
