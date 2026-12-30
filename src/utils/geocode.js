// TRREB gives no map coordinates, so addresses are looked up through Mapbox.
// Results are kept only while the page is open, as Mapbox's terms require.

const cache = new Map();
const ONTARIO = '-95.2,41.6,-74.3,56.9';

async function ask(text, types, token) {
  const r = await fetch(`https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(text)}.json?country=ca&bbox=${ONTARIO}&types=${types}&limit=1&access_token=${token}`);
  if (!r.ok) throw new Error(`geocoder ${r.status}`);
  return (await r.json()).features?.[0] || null;
}

// Distance between two [lng, lat] points, good enough within a city
const km = ([x1, y1], [x2, y2]) => Math.hypot((x2 - x1) * 111.3 * Math.cos((y1 * Math.PI) / 180), (y2 - y1) * 111.3);

// "15 Elizabeth Street N 1005, Mississauga, ON L5G 2Z3" → without the unit number
function streetAddress(l) {
  const [first, ...rest] = (l.UnparsedAddress || '').split(',');
  const unit = (l.UnitNumber || '').trim();
  const line = unit && first.trim().endsWith(` ${unit}`) ? first.trim().slice(0, -unit.length).trim() : first.trim();
  return [line, ...rest.map(t => t.trim())].filter(Boolean).join(', ');
}

/** → { lat, lng, exact } or null. exact is false when only the postal code could be placed. */
export function locate(listing, token) {
  if (listing.Latitude && listing.Longitude) return Promise.resolve({ lat: listing.Latitude, lng: listing.Longitude, exact: true });
  const address = streetAddress(listing);
  const postal  = (listing.PostalCode || '').toUpperCase().replace(/\s/g, '');
  const id = `${address}|${postal}`;
  if (!cache.has(id)) {
    cache.set(id, (async () => {
      const point = (f, exact) => ({ lat: f.center[1], lng: f.center[0], exact });
      let f = address ? await ask(address, 'address', token) : null;
      if (f && f.relevance < 0.6) f = null;
      // Streets repeat across Ontario, so a match must be in the listing's own postal area.
      // When Mapbox does not say which postal area it found, check the distance instead.
      const found = f?.place_name?.match(/\b([A-Z]\d[A-Z])\s?\d[A-Z]\d\b/)?.[1];
      if (found && found === postal.slice(0, 3)) return point(f, true);
      let p = postal.length === 6 ? await ask(`${postal.slice(0, 3)} ${postal.slice(3)}`, 'postcode', token) : null;
      // For a postal code it does not know, Mapbox returns a similar one from another city
      if (p && !p.place_name.toUpperCase().startsWith(postal.slice(0, 3))) p = null;
      if (p) return f && km(f.center, p.center) < 3 ? point(f, true) : point(p, false);
      // Some listings have a typo in the postal code: accept the street if the city is right
      const city = (listing.UnparsedAddress || '').split(',')[1]?.trim().toLowerCase();
      return f && city && f.place_name.toLowerCase().includes(`, ${city},`) ? point(f, true) : null;
    })().catch(() => { cache.delete(id); return null; }));
  }
  return cache.get(id);
}
