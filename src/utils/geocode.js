// TRREB gives no map coordinates, so addresses are looked up through Mapbox.
// Results are kept only while the page is open, as Mapbox's terms require.

const cache = new Map();
const ONTARIO = '-95.2,41.6,-74.3,56.9';

async function ask(text, types, token) {
  const r = await fetch(`https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(text)}.json?country=ca&bbox=${ONTARIO}&types=${types}&limit=1&access_token=${token}`);
  if (!r.ok) throw new Error(`geocoder ${r.status}`);
  return (await r.json()).features?.[0] || null;
}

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
      const f = address ? await ask(address, 'address', token) : null;
      // Streets repeat across Ontario: only trust a match in the listing's own postal area
      const found = f?.place_name?.match(/\b([A-Z]\d[A-Z])\s?\d[A-Z]\d\b/)?.[1];
      if (f && f.relevance >= 0.6 && (!found || !postal || found === postal.slice(0, 3))) return point(f, true);
      const p = postal.length === 6 ? await ask(`${postal.slice(0, 3)} ${postal.slice(3)}`, 'postcode', token) : null;
      return p ? point(p, false) : null;
    })().catch(() => { cache.delete(id); return null; }));
  }
  return cache.get(id);
}
