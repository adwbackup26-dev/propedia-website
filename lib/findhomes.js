// When an address search finds nothing, look again a little wider, and say what was done.
import { filterFor } from './filter.js';
import { closestStreet, streetOnly } from './address.js';
import { odata } from './trreb.js';
import { GTA_CITIES } from '../src/data/places.js';

const given = query => Object.fromEntries(Object.entries(query).filter(([, v]) => v !== undefined && v !== ''));
const count = async query => (await odata('Property', [['$filter', filterFor(given(query))], ['$top', 1], ['$select', 'ListingKey'], ['$count', 'true']]))['@odata.count'] || 0;
const str = v => String(Array.isArray(v) ? v[0] : v || '').slice(0, 100);

/**
 * Only for a street somebody typed (near), after it found 0 homes. → { query, note } or null.
 * note.kind: 'building' (the unit is not listed, the building has others), 'street' (nothing at that number, the street has homes). note.street: the spelling that was used.
 * note.other: homes at the exact address that the visitor's own filters, or For sale / For lease, are hiding.
 */
export async function lookWider(q) {
  const near = str(q.near), number = str(q.number), unit = str(q.unit);
  if (!near) return null;
  const note = {};
  // No city typed: the same street name can be anywhere in Ontario, so the GTA comes first
  const places = q.city ? [q.city] : [GTA_CITIES, ''];
  const tryOn = async query => { for (const city of places) { const at = given({ ...query, city }); if (await count(at)) return at; } return null; };
  const steps = street => [
    unit && number && ['building', { ...q, near: street, unit: '' }],
    number && ['street', { ...q, near: street, number: '', unit: '', streetOnly: '1' }],
  ].filter(Boolean);

  // Is the address there, but hidden by a filter?
  if (number) {
    const bare = { city: q.city, near, number, unit, propertyType: q.propertyType };
    const [sale, lease] = await Promise.all(['For Sale', 'For Lease'].map(transactionType => count({ ...bare, transactionType }).catch(() => 0)));
    if (sale || lease) note.other = { sale, lease };
  }
  for (const [kind, query] of steps(near)) { const at = await tryOn(query); if (at) return { query: at, note: { ...note, kind, street: near } }; }

  // Not a street we know: drop an ending that can also be part of a name, then look for a close spelling
  const short = streetOnly(near, true);
  const shorter = short !== near && !number && (await tryOn({ ...q, near: short }));
  if (shorter) return { query: shorter, note: { ...note, kind: 'spelling', street: short } };
  const word = short.replace(/[^a-z0-9 ]/gi, ''), esc = s => `'${s.replace(/'/g, "''")}'`;
  if (word.length >= 4 && !note.other) {
    for (const city of places) {
      const base = filterFor(given({ city, transactionType: q.transactionType, propertyType: q.propertyType }));
      const d = await odata('Property', [['$filter', `${base} and (startswith(StreetName,${esc(word.slice(0, 3))}) or contains(StreetName,${esc(word.slice(-4))}))`], ['$top', 1000], ['$select', 'StreetName']]);
      const street = closestStreet(short, (d.value || []).map(l => l.StreetName));
      if (street) for (const [kind, query] of [[number ? 'spelling-number' : 'spelling', { ...q, near: street }], ...steps(street)]) { const at = await tryOn(query); if (at) return { query: at, note: { ...note, kind, street } }; }
    }
  }
  return note.other ? { query: null, note } : null;
}
