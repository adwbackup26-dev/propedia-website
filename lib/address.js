// Reads an address the way people type it. Used by the search box and by /api/listings and /api/search.
// TRREB keeps an address in pieces: StreetNumber '4011', StreetName 'Brickstone', UnitNumber '4307'. The ending (Mews, Avenue) is in neither.

// Endings that are safe to drop even without a house number
const PLAIN = 'street st road rd avenue ave av drive dr boulevard blvd crescent cres cr court crt ct lane ln place pl terrace terr ter circle cir trail trl parkway pkwy way mews gate grove grv close circuit crossing xing square sq row path pathway run walk link mount';
// These can also be part of a name ("Forest Hill"), so they are dropped only after a house number, or when nothing else was found
const MORE = 'common commons cove dale gardens gdns garden glen green heights hts hill hills hollow island keep landing line manor meadow meadows park pass passage point pointe pt private ridge rise sideroad sdrd townline vale valley view villas village vista wood woods wynd estates bend chase concession esplanade promenade prom lawn quay wharf';
const ends = list => new RegExp(`\\s+(?:${list.split(' ').join('|')})\\.?(?:\\s+(?:north|south|east|west|[nsew])\\.?)?$`, 'i');
const SAFE = ends(PLAIN), ALL = ends(`${PLAIN} ${MORE}`), WORDS = `${PLAIN} ${MORE}`.split(' ');

const tidy = s => String(s || '').replace(/\./g, ' ').replace(/\s+/g, ' ').trim();

/** 'Brickstone Mews' → 'Brickstone'. all: also drop endings that can be part of a name. */
export function streetOnly(text, all = false) {
  const s = tidy(text), cut = s.replace(all ? ALL : SAFE, '').trim();
  return cut && !/^the$/i.test(cut) ? cut : s;   // 'The Esplanade' stays whole
}

/** While somebody is still typing: 'brickstone me' may be Brickstone Me(ws) → ['brickstone me', 'brickstone'] */
export function streetTyping(text) {
  const s = tidy(text), full = streetOnly(s, true), words = full.split(' '), last = words.at(-1).toLowerCase();
  return words.length > 1 && WORDS.some(w => w.startsWith(last)) ? [full, words.slice(0, -1).join(' ')] : [full];
}

/** '4307-4011 Brickstone Mews, Mississauga, ON L5B 0J7' → { number: '4011', unit: '4307', street: 'Brickstone', place: 'Mississauga' }. null when it is not a numbered address. */
export function readAddress(text, cities = []) {
  let s = String(text || '').replace(/\s+/g, ' ').trim(), unit = '', place = '';
  s = s.replace(/[\s,]+canada$/i, '').replace(/[\s,]+[a-z]\d[a-z]\s*\d[a-z]\d$/i, '').replace(/[\s,]+(?:on|ont|ontario)\.?$/i, '');

  let m = s.match(/^(?:#|unit|apt|apartment|suite|ste)\.?\s*#?\s*([a-z]?\d+[a-z]?|[a-z]|ph\s?\d*)[\s,-]+(\d+[a-z]?\s.+)$/i) || s.match(/^(\d+[a-z]?)\s*-\s*(\d+[a-z]?\s.+)$/i) || s.match(/^(\d+)\s+(\d+[a-z]?\s+[a-z].+)$/i);   // also '807 4011 brickstone'
  if (m) { unit = m[1]; s = m[2]; }
  m = s.match(/^#?(\d+[a-z]?)\s+(.+)$/i);
  if (!m) return null;
  const number = m[1].toUpperCase(), bits = m[2].split(',').map(t => t.trim()).filter(Boolean);
  let street = bits.shift() || '';

  for (const b of bits) {   // what came after the commas
    const u = b.match(/^(?:#|unit|apt|apartment|suite|ste)\.?\s*#?\s*([a-z0-9]+)$/i) || b.match(/^(\d+[a-z]?)$/i);
    if (u) unit ||= u[1]; else place ||= b;
  }
  const city = !place && cities.find(c => street.toLowerCase().endsWith(` ${c.toLowerCase()}`));   // '90 absolute ave mississauga'
  if (city) { const rest = street.slice(0, -city.length).trim(); if (ALL.test(rest) || /\s#?\d+[a-z]?$/i.test(rest)) { place = city; street = rest; } }

  const u = street.match(/^(.+?)\s+(?:#|unit|apt|apartment|suite|ste)\.?\s*#?\s*([a-z0-9]+)$/i);
  if (u) { unit ||= u[2]; street = u[1]; }
  else { const t = street.match(/^(.+)\s+((?:ph)?\d+[a-z]?)$/i); if (t && ALL.test(t[1])) { unit ||= t[2]; street = t[1]; } }   // '4011 Brickstone Mews 4307'

  street = streetOnly(street, true);
  return /[a-z0-9]{2}/i.test(street) ? { number, unit: unit.replace(/\s/g, '').toUpperCase(), street, place } : null;
}

const plain = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
function distance(a, b) {   // how many letters are different, missing, extra or swapped
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
/** The street in the list that is spelled almost the same, or ''. Short names must match more closely. */
export function closestStreet(typed, names) {
  const t = plain(typed), most = t.length < 5 ? 1 : t.length < 9 ? 2 : 3;
  let best = '', score = most + 1;
  for (const n of new Set(names.filter(Boolean))) { const s = distance(t, plain(n)); if (s < score) { score = s; best = n; } }
  return best;
}
